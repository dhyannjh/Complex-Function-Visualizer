import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from './Complex.ts'
import { reciprocal, square } from './ComplexFunctions.ts'
import { sampleComplexFunction, type ComplexRegion } from './ComplexSampler.ts'

const region: ComplexRegion = {
  real: { min: -1, max: 1 },
  imaginary: { min: -2, max: 2 },
}

test('generates an evenly spaced density grid including all bounds', () => {
  const grid = sampleComplexFunction((z) => z, region, 1)

  assert.equal(grid.samplesPerUnit, 1)
  assert.equal(grid.realPointCount, 3)
  assert.equal(grid.imaginaryPointCount, 5)
  assert.equal(grid.samples.length, 5)
  assert.equal(grid.samples.every((row) => row.length === 3), true)
  assert.deepEqual(
    grid.samples.map((row) => row.map(({ input }) => [input.real, input.imaginary])),
    [
      [[-1, -2], [0, -2], [1, -2]],
      [[-1, -1], [0, -1], [1, -1]],
      [[-1, 0], [0, 0], [1, 0]],
      [[-1, 1], [0, 1], [1, 1]],
      [[-1, 2], [0, 2], [1, 2]],
    ],
  )
})

test('uses density independently for each axis and supports non-integer extents', () => {
  const nonIntegerRegion: ComplexRegion = {
    real: { min: 0, max: 1.5 },
    imaginary: { min: -0.25, max: 0.25 },
  }
  const grid = sampleComplexFunction((z) => z, nonIntegerRegion, 2)

  assert.equal(grid.realPointCount, 4)
  assert.equal(grid.imaginaryPointCount, 2)
  assert.deepEqual(
    grid.samples[0].map(({ input }) => input.real),
    [0, 0.5, 1, 1.5],
  )
  assert.deepEqual(
    grid.samples.map((row) => row[0].input.imaginary),
    [-0.25, 0.25],
  )
})

test('100 samples per unit over two by one units produces 201 by 101 points', () => {
  const rectangle: ComplexRegion = {
    real: { min: -1, max: 1 },
    imaginary: { min: 0, max: 1 },
  }
  let evaluationCount = 0
  const grid = sampleComplexFunction((z) => {
    evaluationCount += 1
    return z
  }, rectangle, 100)

  assert.equal(grid.realPointCount, 201)
  assert.equal(grid.imaginaryPointCount, 101)
  assert.equal(grid.samples.flat().length, 20_301)
  assert.equal(evaluationCount, 20_301)
})

test('performs one evaluation per generated grid point', () => {
  let evaluationCount = 0
  sampleComplexFunction((z) => {
    evaluationCount += 1
    return z
  }, region, 2)

  assert.equal(evaluationCount, 5 * 9)
})

test('evaluates known functions and stores input and output values', () => {
  const squareGrid = sampleComplexFunction(square, region, 1)
  const originSample = squareGrid.samples[2][1]

  assert.equal(originSample.valid, true)
  if (originSample.valid) {
    assert.deepEqual(originSample.input, new Complex(0, 0))
    assert.deepEqual(originSample.output, new Complex(0, 0))
  }

  const reciprocalGrid = sampleComplexFunction(reciprocal, region, 1)
  const corner = reciprocalGrid.samples[0][0]
  assert.equal(corner.valid, true)
  if (corner.valid) {
    assert.deepEqual(corner.output, new Complex(-0.2, 0.4))
  }
})

test('marks exceptions at individual points without stopping the grid', () => {
  const grid = sampleComplexFunction(reciprocal, region, 1)
  const zeroSample = grid.samples[2][1]

  assert.equal(zeroSample.valid, false)
  if (!zeroSample.valid) {
    assert.deepEqual(zeroSample.input, new Complex(0, 0))
    assert.match(zeroSample.error, /Cannot divide by zero/)
  }

  assert.equal(grid.samples.flat().filter((sample) => sample.valid).length, 14)
})

test('marks invalid function results rather than treating them as samples', () => {
  const invalidFunction = () => ({ real: Number.NaN, imaginary: 0 }) as Complex
  const grid = sampleComplexFunction(invalidFunction, region, 1)

  assert.equal(grid.samples.flat().every((sample) => !sample.valid), true)
  for (const sample of grid.samples.flat()) {
    if (!sample.valid) assert.match(sample.error, /finite Complex value/)
  }
})

test('rejects invalid density and bounds before sampling', () => {
  assert.throws(() => sampleComplexFunction((z) => z, region, 0), /positive safe integer/)
  assert.throws(() => sampleComplexFunction((z) => z, region, 2.5), /positive safe integer/)
  assert.throws(
    () => sampleComplexFunction((z) => z, { ...region, real: { min: 1, max: 1 } }, 2),
    /min must be less than max/,
  )
  assert.throws(
    () => sampleComplexFunction((z) => z, { ...region, imaginary: { min: 0, max: Infinity } }, 2),
    /must be finite/,
  )
})
