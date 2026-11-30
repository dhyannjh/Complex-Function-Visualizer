import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from './Complex.ts'
import { reciprocal, square } from './ComplexFunctions.ts'
import { sampleComplexFunction, type ComplexRegion } from './ComplexSampler.ts'

const region: ComplexRegion = {
  real: { min: -1, max: 1 },
  imaginary: { min: -2, max: 2 },
}

test('generates an evenly spaced grid including all bounds', () => {
  const grid = sampleComplexFunction((z) => z, region, 3)

  assert.equal(grid.resolution, 3)
  assert.equal(grid.samples.length, 3)
  assert.equal(grid.samples.every((row) => row.length === 3), true)
  assert.deepEqual(
    grid.samples.map((row) => row.map(({ input }) => [input.real, input.imaginary])),
    [
      [[-1, -2], [0, -2], [1, -2]],
      [[-1, 0], [0, 0], [1, 0]],
      [[-1, 2], [0, 2], [1, 2]],
    ],
  )
})

test('performs resolution squared evaluations', () => {
  let evaluationCount = 0
  sampleComplexFunction((z) => {
    evaluationCount += 1
    return z
  }, region, 4)

  assert.equal(evaluationCount, 16)
})

test('evaluates known functions and stores input and output values', () => {
  const squareGrid = sampleComplexFunction(square, region, 3)
  const center = squareGrid.samples[1][1]

  assert.equal(center.valid, true)
  if (center.valid) {
    assert.deepEqual(center.input, new Complex(0, 0))
    assert.deepEqual(center.output, new Complex(0, 0))
  }

  const reciprocalGrid = sampleComplexFunction(reciprocal, region, 2)
  const corner = reciprocalGrid.samples[0][0]
  assert.equal(corner.valid, true)
  if (corner.valid) {
    assert.deepEqual(corner.output, new Complex(-0.2, 0.4))
  }
})

test('marks exceptions at individual points without stopping the grid', () => {
  const grid = sampleComplexFunction(reciprocal, region, 3)
  const zeroSample = grid.samples[1][1]

  assert.equal(zeroSample.valid, false)
  if (!zeroSample.valid) {
    assert.deepEqual(zeroSample.input, new Complex(0, 0))
    assert.match(zeroSample.error, /Cannot divide by zero/)
  }

  assert.equal(grid.samples.flat().filter((sample) => sample.valid).length, 8)
})

test('marks invalid function results rather than treating them as samples', () => {
  const invalidFunction = () => ({ real: Number.NaN, imaginary: 0 }) as Complex
  const grid = sampleComplexFunction(invalidFunction, region, 2)

  assert.equal(grid.samples.flat().every((sample) => !sample.valid), true)
  for (const sample of grid.samples.flat()) {
    if (!sample.valid) assert.match(sample.error, /finite Complex value/)
  }
})

test('rejects invalid resolution and bounds before sampling', () => {
  assert.throws(() => sampleComplexFunction((z) => z, region, 1), /at least 2/)
  assert.throws(() => sampleComplexFunction((z) => z, region, 2.5), /at least 2/)
  assert.throws(
    () => sampleComplexFunction((z) => z, { ...region, real: { min: 1, max: 1 } }, 2),
    /min must be less than max/,
  )
  assert.throws(
    () => sampleComplexFunction((z) => z, { ...region, imaginary: { min: 0, max: Infinity } }, 2),
    /must be finite/,
  )
})
