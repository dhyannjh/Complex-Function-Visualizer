import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from '../math/Complex.ts'
import type { ComplexFunction } from '../math/ComplexSampler.ts'
import { createSliceGeometry, createSweptSurfaceGeometry } from './sliceGeometry.ts'

test('slice sampling keeps invalid points and does not connect across a singularity', () => {
  const reciprocal: ComplexFunction = (input) => new Complex(1, 0).divide(input)
  const result = createSliceGeometry(reciprocal, 0, -1, 1)
  const indices = result.geometry.getIndex()?.array ?? []

  assert.equal(result.samples.length, 81)
  assert.equal(result.invalidCount, 1)
  assert.equal(result.samples[40].output, null)
  assert.equal(indices.length, 2 * (result.samples.length - 3))
  result.geometry.dispose()
})

test('swept surface omits invalid and out-of-window samples', () => {
  const reciprocal: ComplexFunction = (input) => new Complex(1, 0).divide(input)
  const result = createSweptSurfaceGeometry(reciprocal, -1, 1, -1, 1, 0.75)
  const positions = result.geometry.getAttribute('position').count
  const indexCount = result.geometry.getIndex()?.count ?? 0

  assert.ok(result.invalidSamples > 0)
  assert.ok(result.clippedSamples > 0)
  assert.ok(indexCount > 0)
  assert.ok(indexCount < (positions - 1) * 6)
  result.geometry.dispose()
})
