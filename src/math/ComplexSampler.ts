import { Complex } from './Complex.ts'

export interface AxisBounds {
  min: number
  max: number
}

export interface ComplexRegion {
  real: AxisBounds
  imaginary: AxisBounds
}

export type ComplexFunction = (input: Complex) => Complex

export interface ValidComplexSample {
  input: Complex
  valid: true
  output: Complex
}

export interface InvalidComplexSample {
  input: Complex
  valid: false
  error: string
}

export type ComplexSample = ValidComplexSample | InvalidComplexSample

/** Rows are ordered by imaginary coordinate; columns by real coordinate. */
export interface ComplexSampleGrid {
  samplesPerUnit: number
  realPointCount: number
  imaginaryPointCount: number
  samples: ComplexSample[][]
}

function validateBounds(axis: AxisBounds, axisName: string): void {
  if (!Number.isFinite(axis.min) || !Number.isFinite(axis.max) || axis.min >= axis.max) {
    throw new RangeError(`${axisName} bounds must be finite and min must be less than max.`)
  }
}

function coordinateAt(index: number, intervals: number, bounds: AxisBounds): number {
  if (index === 0) return bounds.min
  if (index === intervals) return bounds.max
  return bounds.min + (bounds.max - bounds.min) * (index / intervals)
}

function invalidSample(input: Complex, error: unknown): InvalidComplexSample {
  return {
    input,
    valid: false,
    error: error instanceof Error ? error.message : 'Function evaluation failed.',
  }
}

/**
 * Samples a complex function over a rectangular region at the requested density.
 * Both region bounds are included; each axis is spaced uniformly using at least
 * the requested number of intervals per unit.
 */
export function sampleComplexFunction(
  fn: ComplexFunction,
  region: ComplexRegion,
  samplesPerUnit: number,
): ComplexSampleGrid {
  if (!Number.isSafeInteger(samplesPerUnit) || samplesPerUnit < 1) {
    throw new RangeError('Samples per unit must be a positive safe integer.')
  }

  validateBounds(region.real, 'Real-axis')
  validateBounds(region.imaginary, 'Imaginary-axis')

  const realIntervals = intervalCount(region.real, samplesPerUnit)
  const imaginaryIntervals = intervalCount(region.imaginary, samplesPerUnit)
  const realPointCount = realIntervals + 1
  const imaginaryPointCount = imaginaryIntervals + 1

  const samples: ComplexSample[][] = []

  for (let imaginaryIndex = 0; imaginaryIndex < imaginaryPointCount; imaginaryIndex += 1) {
    const imaginary = coordinateAt(imaginaryIndex, imaginaryIntervals, region.imaginary)
    const row: ComplexSample[] = []

    for (let realIndex = 0; realIndex < realPointCount; realIndex += 1) {
      const real = coordinateAt(realIndex, realIntervals, region.real)
      const input = new Complex(real, imaginary)

      try {
        const output: unknown = fn(input)
        if (
          !(output instanceof Complex) ||
          !Number.isFinite(output.real) ||
          !Number.isFinite(output.imaginary)
        ) {
          row.push(invalidSample(input, new TypeError('Function must return a finite Complex value.')))
          continue
        }

        row.push({ input, valid: true, output })
      } catch (error) {
        row.push(invalidSample(input, error))
      }
    }

    samples.push(row)
  }

  return { samplesPerUnit, realPointCount, imaginaryPointCount, samples }
}

function intervalCount(bounds: AxisBounds, samplesPerUnit: number): number {
  const estimatedIntervals = (bounds.max - bounds.min) * samplesPerUnit
  const nearestInteger = Math.round(estimatedIntervals)
  const roundingTolerance = Number.EPSILON * Math.max(1, Math.abs(estimatedIntervals)) * 4
  const count = Math.max(1,
    Math.abs(estimatedIntervals - nearestInteger) <= roundingTolerance
      ? nearestInteger
      : Math.ceil(estimatedIntervals),
  )

  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError('Bounds and samples per unit produce an unsupported grid size.')
  }

  return count
}
