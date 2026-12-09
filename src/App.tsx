import { useState } from 'react'
import type { FormEvent } from 'react'
import { Complex } from './math/Complex.ts'
import type { ComplexFunction } from './math/ComplexSampler.ts'
import { parseComplexFunction } from './parser/index.ts'
import ComplexSliceView from './4D Slice Visualization/ComplexSliceView.tsx'
import ComplexSurfaceView from './visualization/3d/ComplexSurfaceView.tsx'
import { DISPLAY_MAGNITUDE_LIMIT, MAGNITUDE_PHASE_DOMAIN } from './visualization/3d/surfaceGeometry.ts'
import './App.css'

type VisualizationView = 'slice' | 'surface'
const IMAGINARY_MIN = -20
const IMAGINARY_MAX = 20
const INPUT_BOUND_LIMIT = 100

function formatComplex(value: Complex): string {
  const real = Number(value.real.toPrecision(5))
  const imaginary = Number(Math.abs(value.imaginary).toPrecision(5))
  const realText = String(real)
  if (imaginary === 0) return realText
  if (real === 0) return `${value.imaginary < 0 ? '−' : ''}${imaginary}i`
  return `${realText} ${value.imaginary < 0 ? '−' : '+'} ${imaginary}i`
}

export default function App() {
  const [view, setView] = useState<VisualizationView>('slice')
  const [expression, setExpression] = useState('z^2')
  const [activeExpression, setActiveExpression] = useState('z^2')
  const [expressionError, setExpressionError] = useState('')
  const [fn, setFn] = useState<ComplexFunction>(() => parseComplexFunction('z^2'))
  const [imaginaryInput, setImaginaryInput] = useState(0)
  const [imaginaryDraft, setImaginaryDraft] = useState('0.00')
  const [realMin, setRealMin] = useState(-10)
  const [realMax, setRealMax] = useState(10)
  const [realMinDraft, setRealMinDraft] = useState('-10')
  const [realMaxDraft, setRealMaxDraft] = useState('10')
  const [boundsError, setBoundsError] = useState('')
  const [samplesPerUnit, setSamplesPerUnit] = useState(20)
  const [showGrid, setShowGrid] = useState(true)
  const [showSweep, setShowSweep] = useState(true)
  const [pointRealDraft, setPointRealDraft] = useState('1')
  const [pointImaginaryDraft, setPointImaginaryDraft] = useState('0')
  const [selectedPoint, setSelectedPoint] = useState<Complex | null>(null)
  const [pointError, setPointError] = useState('')
  const imaginarySliderMin = Math.min(IMAGINARY_MIN, selectedPoint?.imaginary ?? IMAGINARY_MIN)
  const imaginarySliderMax = Math.max(IMAGINARY_MAX, selectedPoint?.imaginary ?? IMAGINARY_MAX)
  const pointOutsideSurfaceWindow = Boolean(selectedPoint && (
    selectedPoint.real < MAGNITUDE_PHASE_DOMAIN.real.min
    || selectedPoint.real > MAGNITUDE_PHASE_DOMAIN.real.max
    || selectedPoint.imaginary < MAGNITUDE_PHASE_DOMAIN.imaginary.min
    || selectedPoint.imaginary > MAGNITUDE_PHASE_DOMAIN.imaginary.max
  ))
  let evaluationOutput: Complex | null = null
  let evaluationError = ''
  if (selectedPoint) {
    try {
      const result: unknown = fn(selectedPoint)
      if (!(result instanceof Complex) || !Number.isFinite(result.real) || !Number.isFinite(result.imaginary)) {
        throw new TypeError('Function must return a finite complex value.')
      }
      evaluationOutput = result
    } catch (error) {
      evaluationError = error instanceof Error ? error.message : 'Could not evaluate this point.'
    }
  }
  const pointBeyondMagnitudeCap = Boolean(evaluationOutput && evaluationOutput.magnitude() > DISPLAY_MAGNITUDE_LIMIT)

  function updateExpression(value: string) {
    setExpression(value)
    try {
      const nextFunction = parseComplexFunction(value)
      setFn(() => nextFunction)
      setActiveExpression(value)
      setExpressionError('')
    } catch (error) {
      setExpressionError(error instanceof Error ? error.message : 'Could not parse this expression.')
    }
  }

  function commitBounds() {
    const nextMin = Number(realMinDraft)
    const nextMax = Number(realMaxDraft)
    if (realMinDraft.trim() === '' || realMaxDraft.trim() === '' || !Number.isFinite(nextMin) || !Number.isFinite(nextMax)) {
      setBoundsError('Enter finite real bounds.')
      return
    }
    if (Math.abs(nextMin) > INPUT_BOUND_LIMIT || Math.abs(nextMax) > INPUT_BOUND_LIMIT) {
      setBoundsError(`Bounds must be between −${INPUT_BOUND_LIMIT} and ${INPUT_BOUND_LIMIT}.`)
      return
    }
    if (nextMin >= nextMax) {
      setBoundsError('Minimum must be less than maximum.')
      return
    }
    setRealMin(nextMin)
    setRealMax(nextMax)
    setRealMinDraft(String(nextMin))
    setRealMaxDraft(String(nextMax))
    setBoundsError('')
  }

  function commitImaginaryInput() {
    const value = Number(imaginaryDraft)
    if (!Number.isFinite(value) || imaginaryDraft.trim() === '') {
      setImaginaryDraft(imaginaryInput.toFixed(2))
      return
    }
    const bounded = Math.min(imaginarySliderMax, Math.max(imaginarySliderMin, value))
    setImaginaryInput(bounded)
    setImaginaryDraft(String(bounded))
  }

  function evaluatePoint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const real = Number(pointRealDraft)
    const imaginary = Number(pointImaginaryDraft)
    if (pointRealDraft.trim() === '' || pointImaginaryDraft.trim() === '' || !Number.isFinite(real) || !Number.isFinite(imaginary)) {
      setPointError('Enter finite real and imaginary values.')
      return
    }
    if (Math.abs(real) > INPUT_BOUND_LIMIT || Math.abs(imaginary) > INPUT_BOUND_LIMIT) {
      setPointError(`Real and imaginary inputs must be between −${INPUT_BOUND_LIMIT} and ${INPUT_BOUND_LIMIT}.`)
      return
    }
    setSelectedPoint(new Complex(real, imaginary))
    setImaginaryInput(imaginary)
    setImaginaryDraft(String(imaginary))
    const nextRealMin = Math.min(realMin, real)
    const nextRealMax = Math.max(realMax, real)
    setRealMin(nextRealMin)
    setRealMax(nextRealMax)
    setRealMinDraft(String(nextRealMin))
    setRealMaxDraft(String(nextRealMax))
    setBoundsError('')
    setPointError('')
  }

  return (
    <main className="visualizer-app">
      <header className="visualizer-header">
        <div className="visualizer-brand"><span aria-hidden="true">ℂ</span><div><small>Graphing</small><h1>Complex Function Visualizer</h1></div></div>
        <label className="app-field view-picker"><span>View</span><select value={view} onChange={(event) => setView(event.target.value as VisualizationView)}><option value="slice">4D slice</option><option value="surface">Magnitude &amp; phase</option></select></label>
      </header>

      <section className="shared-controls" aria-label="Plot controls">
        <label className="app-field slider-field"><span>Fixed imaginary input <strong>{Number(imaginaryInput.toPrecision(5))}i</strong></span><input type="range" min={imaginarySliderMin} max={imaginarySliderMax} step="any" value={imaginaryInput} disabled={view === 'surface'} onChange={(event) => { const next = Number(event.target.value); setImaginaryInput(next); setImaginaryDraft(String(next)) }} aria-label="Imaginary input value"/><small><span>{imaginarySliderMin}i</span><span>{imaginarySliderMax}i</span></small></label>
        <label className="app-field compact-field"><span>Im z</span><input type="number" min={imaginarySliderMin} max={imaginarySliderMax} step="any" value={imaginaryDraft} disabled={view === 'surface'} onChange={(event) => setImaginaryDraft(event.target.value)} onBlur={commitImaginaryInput} aria-label="Type imaginary input value"/></label>
        <label className="app-field slider-field density-field"><span>Sampling density <strong>{samplesPerUnit} / unit</strong></span><input type="range" min="5" max="40" step="5" value={samplesPerUnit} disabled={view === 'slice'} onChange={(event) => setSamplesPerUnit(Number(event.target.value))} aria-label="Surface sampling density"/><small><span>5</span><span>40</span></small></label>
        <button className={`view-toggle${showGrid ? ' is-active' : ''}`} type="button" aria-pressed={showGrid} disabled={view === 'surface'} onClick={() => setShowGrid((value) => !value)}>Grid {showGrid ? 'on' : 'off'}</button>
        <button className={`view-toggle${showSweep ? ' is-active' : ''}`} type="button" aria-pressed={showSweep} disabled={view === 'surface'} onClick={() => setShowSweep((value) => !value)}>Sweep {showSweep ? 'on' : 'off'}</button>
      </section>

      <section className="visualizer-workspace">
        <div className="plot-panel">
          <div className="plot-heading"><span><i/>Graph <code>f(z) = {activeExpression}</code></span><small>{view === 'slice' ? `z = x + ${imaginaryInput.toFixed(2)}i, x ∈ [${realMin}, ${realMax}]` : 'z ∈ [−2, 2] + i[−2, 2]'}</small></div>
          <div className="plot-stage">
            {view === 'slice'
              ? <ComplexSliceView fn={fn} realMin={realMin} realMax={realMax} imaginaryInput={imaginaryInput} showGrid={showGrid} showSurface={showSweep} evaluationPoint={evaluationOutput ? selectedPoint : null} evaluationOutput={evaluationOutput}/>
              : <ComplexSurfaceView fn={fn} samplesPerUnit={samplesPerUnit} evaluationPoint={evaluationOutput ? selectedPoint : null} evaluationOutput={evaluationOutput}/>}
            <div className="plot-hint">Drag to rotate <span>·</span> Scroll to zoom</div>
          </div>
          <div className="plot-footer"><span>Same expression in either view</span><span>{view === 'slice' ? 'Surface output clipped to ±10' : 'Magnitude display capped at 8'}</span></div>
        </div>
        <aside className="settings-panel">
          <section className="settings-section">
            <p className="section-kicker">Expression</p>
            <label className="expression-label" htmlFor="complex-expression">Enter a complex function</label>
            <input id="complex-expression" className="expression-input" value={expression} onChange={(event) => updateExpression(event.target.value)} aria-describedby={expressionError ? 'expression-error' : undefined} aria-invalid={Boolean(expressionError)} spellCheck={false} autoComplete="off"/>
            {expressionError && <p id="expression-error" className="error-message" role="alert">{expressionError} Showing f(z) = {activeExpression}.</p>}
            <form className="point-evaluation" onSubmit={evaluatePoint}>
              <p className="point-evaluation-title">Evaluate at a point</p>
              <div className="point-inputs">
                <label><span>Re z</span><input type="number" step="any" value={pointRealDraft} onChange={(event) => setPointRealDraft(event.target.value)} aria-label="Real part of evaluation input"/></label>
                <label><span>Im z</span><input type="number" step="any" value={pointImaginaryDraft} onChange={(event) => setPointImaginaryDraft(event.target.value)} aria-label="Imaginary part of evaluation input"/></label>
              </div>
              <button className="evaluate-button" type="submit">Evaluate</button>
              {pointError && <p className="error-message" role="alert">{pointError}</p>}
              {selectedPoint && <p className={`point-result${evaluationError ? ' has-error' : ''}`} role={evaluationError ? 'alert' : undefined}>{evaluationError ? `f(${formatComplex(selectedPoint)}) is undefined: ${evaluationError}` : `f(${formatComplex(selectedPoint)}) = ${formatComplex(evaluationOutput!)}`}</p>}
              {selectedPoint && evaluationOutput && <p className={`point-marker-note${view === 'surface' && pointOutsideSurfaceWindow ? ' is-warning' : ''}`} role={view === 'surface' && pointOutsideSurfaceWindow ? 'status' : undefined}>
                {view === 'surface' && pointOutsideSurfaceWindow
                  ? `Outside this view’s input window (Re z ${MAGNITUDE_PHASE_DOMAIN.real.min} to ${MAGNITUDE_PHASE_DOMAIN.real.max}, Im z ${MAGNITUDE_PHASE_DOMAIN.imaginary.min} to ${MAGNITUDE_PHASE_DOMAIN.imaginary.max}). The red dot stays at the actual input and may be offscreen.`
                  : view === 'surface' && pointBeyondMagnitudeCap
                    ? `Magnitude is above ${DISPLAY_MAGNITUDE_LIMIT}; the surface and red dot use the capped height.`
                    : 'Red dot marks this input using its plotted output coordinates.'}
              </p>}
            </form>
          </section>
          <section className="settings-section">
            <p className="section-kicker">Real input range</p>
            <div className="bounds-fields"><label><span>Minimum</span><input type="number" min={-INPUT_BOUND_LIMIT} max={INPUT_BOUND_LIMIT} disabled={view === 'surface'} value={realMinDraft} onChange={(event) => setRealMinDraft(event.target.value)} onBlur={commitBounds}/></label><label><span>Maximum</span><input type="number" min={-INPUT_BOUND_LIMIT} max={INPUT_BOUND_LIMIT} disabled={view === 'surface'} value={realMaxDraft} onChange={(event) => setRealMaxDraft(event.target.value)} onBlur={commitBounds}/></label></div>
            {boundsError && <p className="error-message" role="alert">{boundsError}</p>}
          </section>
          <section className="settings-section view-description">
            <p className="section-kicker">{view === 'slice' ? '4D slice' : 'Magnitude & phase'}</p>
            <p>The selected expression is shared by both views. The Im z slider and real range control the 4D slice; sampling density controls the magnitude and phase surface.</p>
          </section>
        </aside>
      </section>
    </main>
  )
}
