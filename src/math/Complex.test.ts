import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from './Complex.ts'

const close = (actual: number, expected: number, tolerance = 1e-12) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  )
}

const complexClose = (actual: Complex, expected: Complex) => {
  close(actual.real, expected.real)
  close(actual.imaginary, expected.imaginary)
}

test('constructs and preserves real and imaginary components', () => {
  const value = new Complex(3, -2)
  assert.equal(value.real, 3)
  assert.equal(value.imaginary, -2)
  assert.throws(() => new Complex(Number.NaN, 0), RangeError)
  assert.throws(() => new Complex(0, Number.POSITIVE_INFINITY), RangeError)
})

test('adds and subtracts without mutating inputs', () => {
  const left = new Complex(3, 2)
  const right = new Complex(1, -4)
  complexClose(left.add(right), new Complex(4, -2))
  complexClose(left.subtract(right), new Complex(2, 6))
  complexClose(left, new Complex(3, 2))
})

test('multiplies using (a+bi)(c+di) = (ac-bd) + (ad+bc)i', () => {
  complexClose(new Complex(3, 2).multiply(new Complex(1, -4)), new Complex(11, -10))
  complexClose(new Complex(0, 1).multiply(new Complex(0, 1)), new Complex(-1, 0))
})

test('divides, including a denominator with a zero component', () => {
  complexClose(new Complex(3, 2).divide(new Complex(1, -4)), new Complex(-5 / 17, 14 / 17))
  complexClose(new Complex(6, 0).divide(new Complex(2, 0)), new Complex(3, 0))
  complexClose(new Complex(1e308, 1e308).divide(new Complex(1e308, 1e308)), new Complex(1, 0))
  complexClose(new Complex(1e-300, -1e-300).divide(new Complex(1e-300, -1e-300)), new Complex(1, 0))
  assert.throws(() => new Complex(1, 2).divide(new Complex(0, 0)), /Cannot divide by zero/)
})

test('magnitude and argument handle axes and quadrants', () => {
  assert.equal(new Complex(3, 4).magnitude(), 5)
  close(new Complex(-1, 1).argument(), (3 * Math.PI) / 4)
  close(new Complex(0, -2).argument(), -Math.PI / 2)
  assert.throws(() => new Complex(0, 0).argument(), /undefined/)
})

test('returns the complex conjugate', () => {
  complexClose(new Complex(3, -2).conjugate(), new Complex(3, 2))
  complexClose(new Complex(2, 0).conjugate(), new Complex(2, 0))
})

test('raises to positive, zero, and negative integer powers', () => {
  complexClose(new Complex(1, 1).pow(2), new Complex(0, 2))
  complexClose(new Complex(2, -3).pow(0), new Complex(1, 0))
  complexClose(new Complex(0, 1).pow(-1), new Complex(0, -1))
  assert.throws(() => new Complex(0, 0).pow(-1), /Cannot divide by zero/)
  assert.throws(() => new Complex(2, 1).pow(1.5), /safe integer/)
  assert.throws(() => new Complex(2, 1).pow(Number.MAX_SAFE_INTEGER + 1), /safe integer/)
})
