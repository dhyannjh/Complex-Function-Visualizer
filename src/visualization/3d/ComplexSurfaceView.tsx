import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AmbientLight,
  AxesHelper,
  Color,
  DirectionalLight,
  DoubleSide,
  GridHelper,
  Mesh,
  MeshStandardMaterial,
  Material,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { exponential, reciprocal, square } from '../../math/ComplexFunctions.ts'
import { sampleComplexFunction, type ComplexRegion } from '../../math/ComplexSampler.ts'
import {
  createSurfaceGeometry,
  DISPLAY_MAGNITUDE_LIMIT,
  SURFACE_HEIGHT_SCALE,
} from './surfaceGeometry.ts'
import { createOrientationGizmo, createPlotMarkers, syncOrientationCamera } from './sceneGuides.ts'
import './ComplexSurfaceView.css'

const DOMAIN: ComplexRegion = {
  real: { min: -2, max: 2 },
  imaginary: { min: -2, max: 2 },
}

const DEMOS = [
  { id: 'square', label: 'z²', description: 'f(z) = z²', evaluate: square },
  { id: 'exponential', label: 'eᶻ', description: 'f(z) = eᶻ', evaluate: exponential },
  { id: 'reciprocal', label: '1/z', description: 'f(z) = 1/z', evaluate: reciprocal },
] as const

const INITIAL_DENSITY = 20
const MIN_DENSITY = 5
const MAX_DENSITY = 40

interface SurfaceStats {
  pointCount: number
  invalidSamples: number
  clippedSamples: number
}

function disposeMaterials(material: Material | Material[]): void {
  for (const item of Array.isArray(material) ? material : [material]) item.dispose()
}

export default function ComplexSurfaceView() {
  const hostRef = useRef<HTMLDivElement>(null)
  const surfaceRef = useRef<Mesh | null>(null)
  const [demoId, setDemoId] = useState<(typeof DEMOS)[number]['id']>('square')
  const [samplesPerUnit, setSamplesPerUnit] = useState(INITIAL_DENSITY)
  const [stats, setStats] = useState<SurfaceStats | null>(null)
  const demo = DEMOS.find((candidate) => candidate.id === demoId) ?? DEMOS[0]

  const grid = useMemo(
    () => sampleComplexFunction(demo.evaluate, DOMAIN, samplesPerUnit),
    [demo, samplesPerUnit],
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
      renderer.dispose()
      renderer.domElement.remove()
      surfaceRef.current = null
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
    setStats({
      pointCount: grid.realPointCount * grid.imaginaryPointCount,
      invalidSamples: result.invalidSamples,
      clippedSamples: result.clippedSamples,
    })
  }, [grid])

  return (
    <main className="cv3d-app">
      <header className="cv3d-header">
        <div className="cv3d-brand">
          <div className="cv3d-brand-mark" aria-hidden="true">ℂ</div>
          <div>
            <p className="cv3d-eyebrow">Interactive mathematics</p>
            <h1>Complex Function Visualizer</h1>
          </div>
        </div>
        <div className="cv3d-controls">
          <label className="cv3d-control">
            <span>Function</span>
            <select value={demoId} onChange={(event) => setDemoId(event.target.value as typeof demoId)}>
              {DEMOS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label className="cv3d-control cv3d-density">
            <span>Sampling density <strong>{samplesPerUnit} / unit</strong></span>
            <input
              type="range"
              min={MIN_DENSITY}
              max={MAX_DENSITY}
              step="5"
              value={samplesPerUnit}
              onChange={(event) => setSamplesPerUnit(Number(event.target.value))}
            />
          </label>
        </div>
      </header>

      <section className="cv3d-workspace" aria-label="Complex function 3D visualization">
        <div className="cv3d-view-panel">
          <div className="cv3d-view-heading">
            <div>
              <span className="cv3d-live-indicator" />
              <span>3D surface</span>
              <span className="cv3d-equation">{demo.description}</span>
            </div>
            <span className="cv3d-domain">z ∈ [-2, 2] + i[-2, 2]</span>
          </div>
          <div className="cv3d-canvas-wrap">
            <div ref={hostRef} className="cv3d-canvas" />
            <div className="cv3d-interaction-hint">Drag to rotate <span>·</span> Scroll to zoom</div>
          </div>
          <div className="cv3d-view-footer">
            <span>{stats ? `${stats.pointCount.toLocaleString()} samples` : 'Preparing samples…'}</span>
            <span>Height display capped at |f(z)| = {DISPLAY_MAGNITUDE_LIMIT}</span>
          </div>
        </div>

        <aside className="cv3d-inspector">
          <div className="cv3d-inspector-section">
            <p className="cv3d-eyebrow">Visual encoding</p>
            <h2>Four real values, one view</h2>
            <p className="cv3d-description">
              The input complex number sets the horizontal position. Output magnitude sets height;
              output phase sets color.
            </p>
            <div className="cv3d-mapping-row"><span className="cv3d-mapping-dot dot-position" />Input position <code>(Re z, Im z)</code></div>
            <div className="cv3d-mapping-row"><span className="cv3d-mapping-dot dot-height" />Surface height <code>|f(z)|</code></div>
            <div className="cv3d-mapping-row"><span className="cv3d-mapping-dot dot-phase" />Surface color <code>arg(f(z))</code></div>
            <div className="cv3d-phase-legend" aria-label="Phase color legend">
              <div className="cv3d-phase-gradient" />
              <div><span>−π</span><span>0</span><span>π</span></div>
            </div>
            <p className="cv3d-legend-note">Phase is undefined at zero output; zero is shown in neutral gray.</p>
          </div>

          <div className="cv3d-inspector-section cv3d-readout">
            <p className="cv3d-eyebrow">Sampling readout</p>
            <div className="cv3d-stat-row"><span>Grid</span><strong>{grid.realPointCount} × {grid.imaginaryPointCount}</strong></div>
            <div className="cv3d-stat-row"><span>Invalid points</span><strong>{stats?.invalidSamples ?? '—'}</strong></div>
            <div className="cv3d-stat-row"><span>Height-capped points</span><strong>{stats?.clippedSamples ?? '—'}</strong></div>
          </div>

          <div className="cv3d-note">
            <span aria-hidden="true">i</span>
            <p>This is a magnitude-and-phase encoding of a complex function, not a literal 4D projection.</p>
          </div>
        </aside>
      </section>
    </main>
  )
}
