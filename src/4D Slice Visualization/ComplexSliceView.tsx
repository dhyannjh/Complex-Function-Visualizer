import { useEffect, useMemo, useRef } from 'react'
import {
  AmbientLight,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Complex } from '../math/Complex.ts'
import type { ComplexFunction } from '../math/ComplexSampler.ts'
import { createSliceGeometry, createSweptSurfaceGeometry } from './sliceGeometry.ts'

const IMAGINARY_MIN = -20
const IMAGINARY_MAX = 20
const OUTPUT_LIMIT = 10
function createAxisLabel(text: string, position: Vector3, scale = 0.72, color = '#4d504d'): Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 48
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = color
    context.font = '600 26px system-ui, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, canvas.width / 2, canvas.height / 2)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthTest: false }))
  sprite.position.copy(position)
  sprite.scale.set(scale, scale * 0.31, 1)
  return sprite
}

function createCoordinateGuides(realMin: number, realMax: number, showGrid: boolean): { group: Group; dispose: () => void } {
  const group = new Group()
  const tickPositions: number[] = []
  const realInputAxisPositions = [realMin, 0, 0, realMax, 0, 0]
  const realOutputAxisPositions = [0, -OUTPUT_LIMIT, 0, 0, OUTPUT_LIMIT, 0]
  const imaginaryOutputAxisPositions = [0, 0, -OUTPUT_LIMIT, 0, 0, OUTPUT_LIMIT]
  if (showGrid) {
    const gridPositions: number[] = []
    const firstRealGrid = Math.ceil(realMin / 2) * 2
    for (let value = firstRealGrid; value <= realMax; value += 2) {
      if (value !== 0) gridPositions.push(value, -OUTPUT_LIMIT, 0, value, OUTPUT_LIMIT, 0)
    }
    for (let value = -OUTPUT_LIMIT; value <= OUTPUT_LIMIT; value += 2) {
      if (value !== 0) gridPositions.push(realMin, value, 0, realMax, value, 0)
    }
    const gridGeometry = new BufferGeometry()
    gridGeometry.setAttribute('position', new Float32BufferAttribute(gridPositions, 3))
    const gridMaterial = new LineBasicMaterial({ color: '#aeb1ae', transparent: true, opacity: 0.16 })
    group.add(new LineSegments(gridGeometry, gridMaterial))
  }

  for (let value = Math.ceil(realMin / 2) * 2; value <= Math.floor(realMax / 2) * 2; value += 2) {
    tickPositions.push(value, -0.14, 0, value, 0.14, 0)
    group.add(createAxisLabel(String(value), new Vector3(value, -0.38, 0.08), 0.28))
  }
  for (let value = -OUTPUT_LIMIT; value <= OUTPUT_LIMIT; value += 2) {
    tickPositions.push(-0.14, value, 0, 0.14, value, 0)
    group.add(createAxisLabel(String(value), new Vector3(-0.38, value, 0.08), 0.28))
  }

  const addAxis = (positions: number[], color: string) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    const material = new LineBasicMaterial({ color })
    const axis = new LineSegments(geometry, material)
    axis.renderOrder = 2
    group.add(axis)
  }
  addAxis(realInputAxisPositions, '#d9782d')
  addAxis(realOutputAxisPositions, '#373a37')
  addAxis(imaginaryOutputAxisPositions, '#777b77')

  const tickGeometry = new BufferGeometry()
  tickGeometry.setAttribute('position', new Float32BufferAttribute(tickPositions, 3))
  const tickMaterial = new LineBasicMaterial({ color: '#727571' })
  group.add(new LineSegments(tickGeometry, tickMaterial))

  const axisLabels = [
    createAxisLabel('Re z', new Vector3(realMax + 0.55, -0.08, 0.1), 0.55, '#d9782d'),
    createAxisLabel('Re f(z)', new Vector3(0, OUTPUT_LIMIT + 0.75, 0.1), 0.72, '#d9782d'),
    createAxisLabel('Im f(z)', new Vector3(0.15, 0.15, OUTPUT_LIMIT + 0.75), 0.72, '#d9782d'),
  ]
  axisLabels.forEach((label) => group.add(label))

  return {
    group,
    dispose: () => {
      for (const child of group.children) {
        if (child instanceof LineSegments) {
          child.geometry.dispose()
          const material = child.material
          if (Array.isArray(material)) material.forEach((item) => item.dispose())
          else material.dispose()
        }
        if (child instanceof Sprite) {
          const material = child.material as SpriteMaterial
          material.map?.dispose()
          material.dispose()
        }
      }
    },
  }
}

interface ComplexSliceViewProps {
  fn: ComplexFunction
  realMin: number
  realMax: number
  imaginaryInput: number
  showGrid: boolean
  showSurface: boolean
  evaluationPoint: Complex | null
  evaluationOutput: Complex | null
}

export default function ComplexSliceView({ fn, realMin, realMax, imaginaryInput, showGrid, showSurface, evaluationPoint, evaluationOutput }: ComplexSliceViewProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<LineSegments | null>(null)
  const surfaceRef = useRef<Mesh | null>(null)
  const evaluationMarkerRef = useRef<Mesh | null>(null)
  const sceneRef = useRef<Scene | null>(null)
  const cameraRef = useRef<PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const guidesRef = useRef<ReturnType<typeof createCoordinateGuides> | null>(null)
  const guideBoundsRef = useRef<{ min: number; max: number; showGrid: boolean } | null>(null)
  const result = useMemo(() => createSliceGeometry(fn, imaginaryInput, realMin, realMax), [fn, imaginaryInput, realMin, realMax])
  const sweptSurface = useMemo(
    () => createSweptSurfaceGeometry(fn, realMin, realMax, IMAGINARY_MIN, IMAGINARY_MAX, OUTPUT_LIMIT),
    [fn, realMin, realMax],
  )
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      const error = document.createElement('div')
      error.className = 'slice-render-error'
      error.textContent = 'This browser could not create a WebGL renderer.'
      host.appendChild(error)
      return () => error.remove()
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.outputColorSpace = SRGBColorSpace
    renderer.setClearColor('#686a67', 1)
    host.appendChild(renderer.domElement)

    const scene = new Scene()
    scene.background = new Color('#686a67')
    sceneRef.current = scene
    const camera = new PerspectiveCamera(42, 1, 0.1, 100)
    camera.up.set(0, 0, 1)
    camera.position.set(7, 8, 7)
    camera.lookAt(0, 0, 0)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0, 0)
    controls.enableDamping = true
    controls.dampingFactor = 0.075
    cameraRef.current = camera
    controlsRef.current = controls

    scene.add(new AmbientLight('#ffffff', 1.35))
    const guides = createCoordinateGuides(realMin, realMax, showGrid)
    guidesRef.current = guides
    guideBoundsRef.current = { min: realMin, max: realMax, showGrid }
    scene.add(guides.group)
    const surfaceMaterial = new MeshBasicMaterial({
      color: '#c2c4c0',
      transparent: true,
      opacity: 0.3,
      side: DoubleSide,
      depthWrite: false,
    })
    const surface = new Mesh(sweptSurface.geometry, surfaceMaterial)
    surface.renderOrder = 1
    surfaceRef.current = surface
    scene.add(surface)
    const plotMaterial = new LineBasicMaterial({ vertexColors: true, linewidth: 2 })
    const plot = new LineSegments(result.geometry, plotMaterial)
    plot.renderOrder = 2
    lineRef.current = plot
    scene.add(plot)
    const evaluationMarker = new Mesh(
      new SphereGeometry(0.13, 16, 12),
      new MeshBasicMaterial({ color: '#f04444', depthTest: false }),
    )
    evaluationMarker.visible = false
    evaluationMarker.renderOrder = 5
    evaluationMarkerRef.current = evaluationMarker
    scene.add(evaluationMarker)

    const resizeObserver = new ResizeObserver(() => {
      const width = Math.max(host.clientWidth, 1)
      const height = Math.max(host.clientHeight, 1)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    })
    resizeObserver.observe(host)
    renderer.setAnimationLoop(() => {
      controls.update()
      renderer.render(scene, camera)
    })

    return () => {
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect()
      controls.dispose()
      scene.remove(plot)
      scene.remove(evaluationMarker)
      scene.remove(surface)
      scene.remove(guides.group)
      guides.dispose()
      sceneRef.current = null
      cameraRef.current = null
      controlsRef.current = null
      guidesRef.current = null
      guideBoundsRef.current = null
      plot.geometry.dispose()
      plotMaterial.dispose()
      evaluationMarker.geometry.dispose()
      if (Array.isArray(evaluationMarker.material)) evaluationMarker.material.forEach((material) => material.dispose())
      else evaluationMarker.material.dispose()
      surface.geometry.dispose()
      surfaceMaterial.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      lineRef.current = null
      surfaceRef.current = null
      evaluationMarkerRef.current = null
    }
    // The scene is created once; the sampled line is replaced by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    const previous = guidesRef.current
    const previousBounds = guideBoundsRef.current
    if (!scene || !previous || (previousBounds?.min === realMin && previousBounds.max === realMax && previousBounds.showGrid === showGrid)) return
    const boundsChanged = previousBounds?.min !== realMin || previousBounds.max !== realMax
    scene.remove(previous.group)
    previous.dispose()
    const next = createCoordinateGuides(realMin, realMax, showGrid)
    scene.add(next.group)
    guidesRef.current = next
    guideBoundsRef.current = { min: realMin, max: realMax, showGrid }

    const camera = cameraRef.current
    const controls = controlsRef.current
    if (boundsChanged && camera && controls) {
      const center = (realMin + realMax) / 2
      const span = Math.max(realMax - realMin, OUTPUT_LIMIT * 2)
      const distance = span * 0.8
      controls.target.set(center, 0, 0)
      camera.position.set(center + distance * 0.55, distance * 0.63, distance * 0.55)
      camera.far = Math.max(100, distance * 10)
      camera.lookAt(controls.target)
      camera.updateProjectionMatrix()
      controls.minDistance = Math.max(3, distance * 0.25)
      controls.maxDistance = Math.max(22, distance * 3)
      controls.update()
    }
  }, [realMin, realMax, showGrid])

  useEffect(() => {
    const line = lineRef.current
    if (!line) return
    const previous = line.geometry
    if (previous === result.geometry) return
    line.geometry = result.geometry
    previous.dispose()
  }, [result])

  useEffect(() => {
    const surface = surfaceRef.current
    if (!surface) return
    const previous = surface.geometry
    if (previous === sweptSurface.geometry) return
    surface.geometry = sweptSurface.geometry
    previous.dispose()
  }, [sweptSurface])

  useEffect(() => {
    if (surfaceRef.current) surfaceRef.current.visible = showSurface
  }, [showSurface])

  useEffect(() => {
    const marker = evaluationMarkerRef.current
    if (!marker) return
    if (!evaluationPoint || !evaluationOutput) {
      marker.visible = false
      return
    }
    marker.position.set(
      evaluationPoint.real,
      evaluationOutput.real,
      evaluationOutput.imaginary,
    )
    marker.visible = true
  }, [evaluationPoint, evaluationOutput, realMin, realMax])

  return <div ref={hostRef} className="visualization-canvas slice-canvas" aria-label="4D slice visualization" />
}
