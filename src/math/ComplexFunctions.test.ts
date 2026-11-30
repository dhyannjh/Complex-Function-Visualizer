import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from './Complex.ts'
import { cosine, cube, exponential, reciprocal, sine, square } from './ComplexFunctions.ts'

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

test('square and cube use the existing Complex integer power method', () => {
  const z = new Complex(1, 2)
  complexClose(square(z), new Complex(-3, 4))
  complexClose(cube(z), new Complex(-11, -2))
  complexClose(square(new Complex(0, 0)), new Complex(0, 0))
  complexClose(cube(new Complex(2, 0)), new Complex(8, 0))
})

test('exponential handles zero, real, and imaginary inputs', () => {
  complexClose(exponential(new Complex(0, 0)), new Complex(1, 0))
  complexClose(exponential(new Complex(1, 0)), new Complex(Math.E, 0))
  complexClose(exponential(new Complex(0, Math.PI)), new Complex(-1, 0))
})

test('sine handles zero, real, and purely imaginary inputs', () => {
  complexClose(sine(new Complex(0, 0)), new Complex(0, 0))
  complexClose(sine(new Complex(Math.PI / 2, 0)), new Complex(1, 0))
  complexClose(sine(new Complex(0, 1)), new Complex(0, Math.sinh(1)))
})

test('cosine handles zero, real, and purely imaginary inputs', () => {
  complexClose(cosine(new Complex(0, 0)), new Complex(1, 0))
  complexClose(cosine(new Complex(Math.PI, 0)), new Complex(-1, 0))
  complexClose(cosine(new Complex(0, 1)), new Complex(Math.cosh(1), 0))
})

test('reciprocal handles real and imaginary inputs and rejects zero', () => {
  complexClose(reciprocal(new Complex(2, 0)), new Complex(0.5, 0))
  complexClose(reciprocal(new Complex(0, 2)), new Complex(0, -0.5))
  assert.throws(() => reciprocal(new Complex(0, 0)), /Cannot divide by zero/)
})
