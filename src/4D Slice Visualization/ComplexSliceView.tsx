import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AmbientLight,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Points,
  PointsMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { exponential, reciprocal, square } from '../math/ComplexFunctions.ts'
import type { ComplexFunction } from '../math/ComplexSampler.ts'
import { createSliceGeometry } from './sliceGeometry.ts'
import './ComplexSliceView.css'

const REAL_MIN = -2
const REAL_MAX = 2
const IMAGINARY_MIN = -2
const IMAGINARY_MAX = 2
const OUTPUT_LIMIT = 8
const SLICE_STEP = 0.05
const FUNCTIONS: { id: string; label: string; evaluate: ComplexFunction }[] = [
  { id: 'square', label: 'z²', evaluate: square },
  { id: 'exponential', label: 'eᶻ', evaluate: exponential },
  { id: 'reciprocal', label: '1/z', evaluate: reciprocal },
]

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

function createCoordinateGuides(): { group: Group; dispose: () => void } {
  const group = new Group()
  const gridPositions: number[] = []
  const tickPositions: number[] = []
  const axisPositions = [
    REAL_MIN, 0, 0, REAL_MAX, 0, 0,
    0, -OUTPUT_LIMIT, 0, 0, OUTPUT_LIMIT, 0,
    0, 0, -OUTPUT_LIMIT, 0, 0, OUTPUT_LIMIT,
  ]

  // Draw a lattice through the volume, not just a single floor grid.
  for (let y = -OUTPUT_LIMIT; y <= OUTPUT_LIMIT; y += 1) {
    for (let z = -OUTPUT_LIMIT; z <= OUTPUT_LIMIT; z += 1) {
      gridPositions.push(REAL_MIN, y, z, REAL_MAX, y, z)
    }
  }
  for (let x = REAL_MIN; x <= REAL_MAX; x += 1) {
    for (let z = -OUTPUT_LIMIT; z <= OUTPUT_LIMIT; z += 1) {
      gridPositions.push(x, -OUTPUT_LIMIT, z, x, OUTPUT_LIMIT, z)
    }
    for (let y = -OUTPUT_LIMIT; y <= OUTPUT_LIMIT; y += 1) {
      gridPositions.push(x, y, -OUTPUT_LIMIT, x, y, OUTPUT_LIMIT)
    }
  }

  for (let value = REAL_MIN; value <= REAL_MAX; value += 1) {
    tickPositions.push(value, -0.12, 0, value, 0.12, 0)
    group.add(createAxisLabel(String(value), new Vector3(value, -0.34, 0.08), 0.28))
  }
  for (let value = -OUTPUT_LIMIT; value <= OUTPUT_LIMIT; value += 1) {
    tickPositions.push(-0.12, value, 0, 0.12, value, 0)
    tickPositions.push(-0.12, 0, value, 0.12, 0, value)
    group.add(createAxisLabel(String(value), new Vector3(-0.34, value, 0.08), 0.28))
    group.add(createAxisLabel(`${value}i`, new Vector3(0.34, 0.1, value), 0.31))
  }

  const gridGeometry = new BufferGeometry()
  gridGeometry.setAttribute('position', new Float32BufferAttribute(gridPositions, 3))
  const gridMaterial = new LineBasicMaterial({ color: '#aeb0ad', transparent: true, opacity: 0.34 })
  const grid = new LineSegments(gridGeometry, gridMaterial)
  group.add(grid)

  const axisGeometry = new BufferGeometry()
  axisGeometry.setAttribute('position', new Float32BufferAttribute(axisPositions, 3))
  const axisMaterial = new LineBasicMaterial({ color: '#666965' })
  group.add(new LineSegments(axisGeometry, axisMaterial))

  const tickGeometry = new BufferGeometry()
  tickGeometry.setAttribute('position', new Float32BufferAttribute(tickPositions, 3))
  const tickMaterial = new LineBasicMaterial({ color: '#727571' })
  group.add(new LineSegments(tickGeometry, tickMaterial))

  const cornerPositions: number[] = []
  for (const x of [REAL_MIN, REAL_MAX]) {
    for (const y of [-OUTPUT_LIMIT, OUTPUT_LIMIT]) {
      for (const z of [-OUTPUT_LIMIT, OUTPUT_LIMIT]) cornerPositions.push(x, y, z)
    }
  }
  const cornerGeometry = new BufferGeometry()
  cornerGeometry.setAttribute('position', new Float32BufferAttribute(cornerPositions, 3))
  const cornerMaterial = new PointsMaterial({ color: '#777a77', size: 5, sizeAttenuation: false })
  group.add(new Points(cornerGeometry, cornerMaterial))

  const axisLabels = [
    createAxisLabel('Re z', new Vector3(REAL_MAX + 0.55, -0.08, 0.1), 0.55, '#d9782d'),
    createAxisLabel('Re f(z)', new Vector3(0, OUTPUT_LIMIT + 0.75, 0.1), 0.72, '#d9782d'),
    createAxisLabel('Im f(z)', new Vector3(0.15, 0.15, OUTPUT_LIMIT + 0.75), 0.72, '#d9782d'),
  ]
  axisLabels.forEach((label) => group.add(label))

  return {
    group,
    dispose: () => {
      for (const child of group.children) {
        if (child instanceof LineSegments || child instanceof Points) {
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

export default function ComplexSliceView() {
  const hostRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<LineSegments | null>(null)
  const [functionId, setFunctionId] = useState('square')
  const [imaginaryInput, setImaginaryInput] = useState(0)
  const [imaginaryDraft, setImaginaryDraft] = useState('0.00')
  const fn = FUNCTIONS.find((item) => item.id === functionId)?.evaluate ?? square
  const result = useMemo(() => createSliceGeometry(fn, imaginaryInput), [fn, imaginaryInput])
  const invalidCount = result.invalidCount
  const clippedCount = result.samples.reduce((count, sample) => {
    if (!sample.output) return count
    return count + (Math.abs(sample.output.real) > OUTPUT_LIMIT || Math.abs(sample.output.imaginary) > OUTPUT_LIMIT ? 1 : 0)
  }, 0)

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
    renderer.setClearColor('#c8c9c7', 1)
    host.appendChild(renderer.domElement)

    const scene = new Scene()
    scene.background = new Color('#c8c9c7')
    const camera = new PerspectiveCamera(42, 1, 0.1, 100)
    camera.up.set(0, 0, 1)
    camera.position.set(7, 8, 7)
    camera.lookAt(0, 0, 0)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 0, 0)
    controls.enableDamping = true
    controls.dampingFactor = 0.075

    scene.add(new AmbientLight('#ffffff', 1.35))
    const guides = createCoordinateGuides()
    scene.add(guides.group)
    const plotMaterial = new LineBasicMaterial({ vertexColors: true, linewidth: 2 })
    const plot = new LineSegments(result.geometry, plotMaterial)
    lineRef.current = plot
    scene.add(plot)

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
      scene.remove(guides.group)
      guides.dispose()
      plot.geometry.dispose()
      plotMaterial.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      lineRef.current = null
    }
    // The scene is created once; the sampled line is replaced by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const line = lineRef.current
    if (!line) return
    const previous = line.geometry
    if (previous === result.geometry) return
    line.geometry = result.geometry
    previous.dispose()
  }, [result])

  return (
    <main className="slice-app">
      <header className="slice-header">
        <div className="slice-brand">
          <span className="slice-brand-mark" aria-hidden="true">ℂ</span>
          <div><p className="slice-eyebrow">Interactive mathematics</p><h1>Complex Function Visualizer</h1></div>
        </div>
        <div className="slice-controls">
          <label className="slice-control">
            <span>Function</span>
            <select value={functionId} onChange={(event) => setFunctionId(event.target.value)}>
              {FUNCTIONS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label className="slice-control slice-slider">
            <span>Fixed imaginary input <strong>{imaginaryInput.toFixed(2)}i</strong></span>
            <input
              type="range"
              min={IMAGINARY_MIN}
              max={IMAGINARY_MAX}
              step={SLICE_STEP}
              value={imaginaryInput}
              onChange={(event) => {
                const next = Number(event.target.value)
                setImaginaryInput(next)
                setImaginaryDraft(next.toFixed(2))
              }}
              aria-label="Imaginary input value"
            />
            <span className="slice-slider-bounds"><span>{IMAGINARY_MIN}i</span><span>{IMAGINARY_MAX}i</span></span>
          </label>
          <label className="slice-control slice-number-control">
            <span>Enter Im z</span>
            <input
              type="number"
              min={IMAGINARY_MIN}
              max={IMAGINARY_MAX}
              step={SLICE_STEP}
              value={imaginaryDraft}
              onChange={(event) => setImaginaryDraft(event.target.value)}
              onBlur={() => {
                const value = Number(imaginaryDraft)
                if (!Number.isFinite(value) || imaginaryDraft.trim() === '') {
                  setImaginaryDraft(imaginaryInput.toFixed(2))
                  return
                }
                const bounded = Math.min(IMAGINARY_MAX, Math.max(IMAGINARY_MIN, value))
                const snapped = Number((IMAGINARY_MIN + Math.round((bounded - IMAGINARY_MIN) / SLICE_STEP) * SLICE_STEP).toFixed(2))
                setImaginaryInput(snapped)
                setImaginaryDraft(snapped.toFixed(2))
              }}
              aria-label="Type imaginary input value"
            />
          </label>
        </div>
      </header>

      <section className="slice-workspace" aria-label="Complex function input slice visualization">
        <div className="slice-view-panel">
          <div className="slice-view-heading">
            <div><span className="slice-live-indicator" />3D slice <span className="slice-equation">{functionId === 'square' ? 'f(z) = z²' : functionId === 'exponential' ? 'f(z) = eᶻ' : 'f(z) = 1/z'}</span></div>
            <span className="slice-domain">z = x + {imaginaryInput.toFixed(2)}i, x ∈ [{REAL_MIN}, {REAL_MAX}]</span>
          </div>
          <div className="slice-canvas-wrap">
            <div ref={hostRef} className="slice-canvas" />
            <div className="slice-interaction-hint">Drag to rotate <span>·</span> Scroll to zoom</div>
          </div>
          <div className="slice-view-footer">
            <span>{result.samples.length} input samples</span>
            <span>{invalidCount} invalid · {clippedCount} beyond ±{OUTPUT_LIMIT} display range</span>
          </div>
        </div>
        <aside className="slice-inspector">
          <section className="slice-inspector-section">
            <p className="slice-eyebrow">Input slice</p>
            <h2>Hold Im z constant</h2>
            <p className="slice-description">The slider selects one horizontal line in the complex input plane. Each point on that line maps to a point in the output plane.</p>
            <div className="slice-mapping-row"><span>Horizontal axis</span><code>Re z = x</code></div>
            <div className="slice-mapping-row"><span>Second axis</span><code>Re f(z)</code></div>
            <div className="slice-mapping-row"><span>Third axis</span><code>Im f(z)</code></div>
          </section>
          <div className="slice-note"><span aria-hidden="true">i</span><p>This is a 3D view of a 1D slice of the input-output graph in four real coordinates.</p></div>
        </aside>
      </section>
    </main>
  )
}
