import { useEffect, useMemo, useRef } from 'react'
import {
  AmbientLight,
  AxesHelper,
  Color,
  DirectionalLight,
  DoubleSide,
  GridHelper,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Material,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { ComplexFunction } from '../../math/ComplexSampler.ts'
import type { Complex } from '../../math/Complex.ts'
import { sampleComplexFunction, type ComplexRegion } from '../../math/ComplexSampler.ts'
import {
  createSurfaceGeometry,
  DISPLAY_MAGNITUDE_LIMIT,
  SURFACE_HEIGHT_SCALE,
} from './surfaceGeometry.ts'
import { createOrientationGizmo, createPlotMarkers, syncOrientationCamera } from './sceneGuides.ts'

const DOMAIN: ComplexRegion = {
  real: { min: -2, max: 2 },
  imaginary: { min: -2, max: 2 },
}

function disposeMaterials(material: Material | Material[]): void {
  for (const item of Array.isArray(material) ? material : [material]) item.dispose()
}

interface ComplexSurfaceViewProps {
  fn: ComplexFunction
  samplesPerUnit: number
  evaluationPoint: Complex | null
  evaluationOutput: Complex | null
}

export default function ComplexSurfaceView({ fn, samplesPerUnit, evaluationPoint, evaluationOutput }: ComplexSurfaceViewProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const surfaceRef = useRef<Mesh | null>(null)
  const evaluationMarkerRef = useRef<Mesh | null>(null)

  const grid = useMemo(
    () => sampleComplexFunction(fn, DOMAIN, samplesPerUnit),
    [fn, samplesPerUnit],
  )

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      const errorOverlay = document.createElement('div')
      errorOverlay.className = 'cv3d-render-error'
      errorOverlay.setAttribute('role', 'alert')
      errorOverlay.textContent = 'This browser could not create a WebGL renderer.'
      host.appendChild(errorOverlay)
      return () => errorOverlay.remove()
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.outputColorSpace = SRGBColorSpace
    renderer.setClearColor('#c8c9c7', 1)
    host.appendChild(renderer.domElement)

    const scene = new Scene()
    scene.background = new Color('#c8c9c7')

    const plotMarkers = createPlotMarkers()
    scene.add(plotMarkers.group)

    const camera = new PerspectiveCamera(42, 1, 0.1, 100)
    camera.up.set(0, 0, 1)
    camera.position.set(5.8, 6.8, 5.2)
    camera.lookAt(0, 0, 1)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0, 1)
    controls.enableDamping = true
    controls.dampingFactor = 0.075
    controls.minDistance = 3
    controls.maxDistance = 22

    scene.add(new AmbientLight('#ffffff', 1.25))
    const keyLight = new DirectionalLight('#ffffff', 1.8)
    keyLight.position.set(-3, 5, 8)
    scene.add(keyLight)

    const gridHelper = new GridHelper(4, 40, '#929592', '#b4b6b4')
    gridHelper.rotation.x = Math.PI / 2
    gridHelper.position.z = -0.025
    scene.add(gridHelper)

    const realHeightGrid = new GridHelper(4, 16, '#a1a3a0', '#d0d1ce')
    realHeightGrid.scale.z = (DISPLAY_MAGNITUDE_LIMIT * SURFACE_HEIGHT_SCALE) / 4
    realHeightGrid.position.set(0, -2, DISPLAY_MAGNITUDE_LIMIT * SURFACE_HEIGHT_SCALE / 2)
    realHeightGrid.material.transparent = true
    realHeightGrid.material.opacity = 0.72
    realHeightGrid.material.depthWrite = false
    scene.add(realHeightGrid)

    const imaginaryHeightGrid = new GridHelper(4, 16, '#a1a3a0', '#d0d1ce')
    imaginaryHeightGrid.rotation.z = Math.PI / 2
    imaginaryHeightGrid.scale.z = (DISPLAY_MAGNITUDE_LIMIT * SURFACE_HEIGHT_SCALE) / 4
    imaginaryHeightGrid.position.set(-2, 0, DISPLAY_MAGNITUDE_LIMIT * SURFACE_HEIGHT_SCALE / 2)
    imaginaryHeightGrid.material.transparent = true
    imaginaryHeightGrid.material.opacity = 0.72
    imaginaryHeightGrid.material.depthWrite = false
    scene.add(imaginaryHeightGrid)

    const axesHelper = new AxesHelper(2.35)
    const axisColors = axesHelper.geometry.getAttribute('color')
    for (let index = 0; index < axisColors.count; index += 1) {
      axisColors.setXYZ(index, 0.38, 0.39, 0.38)
    }
    axisColors.needsUpdate = true
    scene.add(axesHelper)

    const material = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.04,
      side: DoubleSide,
    })
    const surface = new Mesh(createSurfaceGeometry(grid).geometry, material)
    surfaceRef.current = surface
    scene.add(surface)
    const evaluationMarker = new Mesh(
      new SphereGeometry(0.075, 16, 12),
      new MeshBasicMaterial({ color: '#f04444', depthTest: false }),
    )
    evaluationMarker.visible = false
    evaluationMarker.renderOrder = 5
    evaluationMarkerRef.current = evaluationMarker
    scene.add(evaluationMarker)

    const orientation = createOrientationGizmo()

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
      const width = Math.max(host.clientWidth, 1)
      const height = Math.max(host.clientHeight, 1)
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, width, height)
      renderer.render(scene, camera)

      syncOrientationCamera(camera, controls.target, orientation.camera)
      const gizmoSize = 112
      const gizmoPadding = 12
      const gizmoX = Math.max(0, width - gizmoSize - gizmoPadding)
      const gizmoY = Math.max(0, height - gizmoSize - gizmoPadding)
      renderer.clearDepth()
      renderer.setScissorTest(true)
      renderer.setViewport(gizmoX, gizmoY, gizmoSize, gizmoSize)
      renderer.setScissor(gizmoX, gizmoY, gizmoSize, gizmoSize)
      renderer.render(orientation.scene, orientation.camera)
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, width, height)
    })

    return () => {
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect()
      controls.dispose()
      scene.remove(surface)
      scene.remove(evaluationMarker)
      scene.remove(plotMarkers.group)
      plotMarkers.dispose()
      orientation.dispose()
      gridHelper.geometry.dispose()
      disposeMaterials(gridHelper.material)
      axesHelper.geometry.dispose()
      disposeMaterials(axesHelper.material)
      realHeightGrid.geometry.dispose()
      realHeightGrid.material.dispose()
      imaginaryHeightGrid.geometry.dispose()
      imaginaryHeightGrid.material.dispose()
      surface.geometry.dispose()
      material.dispose()
      evaluationMarker.geometry.dispose()
      if (Array.isArray(evaluationMarker.material)) evaluationMarker.material.forEach((markerMaterial) => markerMaterial.dispose())
      else evaluationMarker.material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      surfaceRef.current = null
      evaluationMarkerRef.current = null
    }
    // The scene and renderer are created once; grid changes replace geometry below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const surface = surfaceRef.current
    if (!surface) return

    const result = createSurfaceGeometry(grid)
    const previousGeometry = surface.geometry
    surface.geometry = result.geometry
    previousGeometry.dispose()
  }, [grid])

  useEffect(() => {
    const marker = evaluationMarkerRef.current
    if (!marker) return
    if (!evaluationPoint || !evaluationOutput) {
      marker.visible = false
      return
    }
    marker.position.set(
      evaluationPoint.real,
      evaluationPoint.imaginary,
      evaluationOutput.magnitude() * SURFACE_HEIGHT_SCALE,
    )
    marker.visible = true
  }, [evaluationPoint, evaluationOutput])

  return <div ref={hostRef} className="visualization-canvas cv3d-canvas" aria-label="Magnitude and phase visualization" />
}
