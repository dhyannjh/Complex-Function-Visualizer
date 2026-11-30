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
  resolution: number
  samples: ComplexSample[][]
}

function validateBounds(axis: AxisBounds, axisName: string): void {
  if (!Number.isFinite(axis.min) || !Number.isFinite(axis.max) || axis.min >= axis.max) {
    throw new RangeError(`${axisName} bounds must be finite and min must be less than max.`)
  }
}

function coordinateAt(index: number, resolution: number, bounds: AxisBounds): number {
  if (index === 0) return bounds.min
  if (index === resolution - 1) return bounds.max
  return bounds.min + (bounds.max - bounds.min) * (index / (resolution - 1))
}

function invalidSample(input: Complex, error: unknown): InvalidComplexSample {
  return {
    input,
    valid: false,
    error: error instanceof Error ? error.message : 'Function evaluation failed.',
  }
}

/**
 * Samples a complex function on a square grid over a rectangular region.
 * Resolution is the number of points per axis, including both endpoints.
 */
export function sampleComplexFunction(
  fn: ComplexFunction,
  region: ComplexRegion,
  resolution: number,
): ComplexSampleGrid {
  if (!Number.isSafeInteger(resolution) || resolution < 2) {
    throw new RangeError('Resolution must be a safe integer of at least 2.')
  }

  validateBounds(region.real, 'Real-axis')
  validateBounds(region.imaginary, 'Imaginary-axis')

  const samples: ComplexSample[][] = []

  for (let imaginaryIndex = 0; imaginaryIndex < resolution; imaginaryIndex += 1) {
    const imaginary = coordinateAt(imaginaryIndex, resolution, region.imaginary)
    const row: ComplexSample[] = []

    for (let realIndex = 0; realIndex < resolution; realIndex += 1) {
      const real = coordinateAt(realIndex, resolution, region.real)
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

  return { resolution, samples }
}
