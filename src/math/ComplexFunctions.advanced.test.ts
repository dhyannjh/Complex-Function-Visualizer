import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from './Complex.ts'
import {
  argument,
  cosine,
  exponential,
  hyperbolicCosine,
  hyperbolicSine,
  hyperbolicTangent,
  inverseCosine,
  inverseSine,
  inverseTangent,
  magnitude,
  naturalLogarithm,
  sine,
  squareRoot,
  tangent,
} from './ComplexFunctions.ts'

const close = (actual: number, expected: number, tolerance = 1e-10) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  )
}

const closeComplex = (actual: Complex, expected: Complex, tolerance = 1e-10) => {
  close(actual.real, expected.real, tolerance)
  close(actual.imaginary, expected.imaginary, tolerance)
}

test('tangent handles ordinary, real, imaginary, and zero inputs', () => {
  closeComplex(tangent(new Complex(0, 0)), new Complex(0, 0))
  closeComplex(tangent(new Complex(Math.PI / 4, 0)), new Complex(1, 0))
  closeComplex(tangent(new Complex(0, 1)), new Complex(0, Math.tanh(1)))
  closeComplex(
    tangent(new Complex(0.3, 0.4)),
    sine(new Complex(0.3, 0.4)).divide(cosine(new Complex(0.3, 0.4))),
  )
})

test('tangent identifies poles and remains finite near a pole', () => {
  assert.throws(() => tangent(new Complex(Math.PI / 2, 0)), /undefined at its real-axis poles/)
  assert.throws(() => tangent(new Complex(-Math.PI / 2, -0)), /undefined at its real-axis poles/)

  const nearPole = tangent(new Complex(Math.PI / 2 - 1e-8, 0))
  assert.ok(Number.isFinite(nearPole.real))
  assert.ok(nearPole.real > 1e7)
  close(nearPole.imaginary, 0)
})

test('tangent remains finite when large imaginary values would overflow sinh and cosh', () => {
  closeComplex(tangent(new Complex(0, 400)), new Complex(0, 1))
  closeComplex(tangent(new Complex(0.3, -400)), new Complex(0, -1))
})

test('natural logarithm handles ordinary, real, and imaginary inputs', () => {
  closeComplex(
    naturalLogarithm(new Complex(1, 1)),
    new Complex(Math.log(Math.sqrt(2)), Math.PI / 4),
  )
  closeComplex(naturalLogarithm(new Complex(4, 0)), new Complex(Math.log(4), 0))
  closeComplex(naturalLogarithm(new Complex(0, 2)), new Complex(Math.log(2), Math.PI / 2))
  assert.throws(() => naturalLogarithm(new Complex(0, 0)), /logarithm of zero is undefined/)
})

test('principal logarithm uses opposite phases on either side of its branch cut', () => {
  const epsilon = 1e-8
  const aboveCut = naturalLogarithm(new Complex(-1, epsilon))
  const belowCut = naturalLogarithm(new Complex(-1, -epsilon))
  const onCut = naturalLogarithm(new Complex(-1, 0))

  close(aboveCut.imaginary, Math.PI, epsilon)
  close(belowCut.imaginary, -Math.PI, epsilon)
  close(onCut.imaginary, Math.PI)
  assert.ok(aboveCut.imaginary > 0)
  assert.ok(belowCut.imaginary < 0)
})

test('principal square root handles ordinary, real, imaginary, and zero inputs', () => {
  closeComplex(squareRoot(new Complex(3, 4)), new Complex(2, 1))
  closeComplex(squareRoot(new Complex(4, 0)), new Complex(2, 0))
  closeComplex(squareRoot(new Complex(-4, 0)), new Complex(0, 2))
  closeComplex(squareRoot(new Complex(0, 4)), new Complex(Math.sqrt(2), Math.sqrt(2)))
  closeComplex(squareRoot(new Complex(0, 0)), new Complex(0, 0))
})

test('principal square root follows its branch choice around the negative real axis', () => {
  const epsilon = 1e-8
  const aboveCut = squareRoot(new Complex(-1, epsilon))
  const belowCut = squareRoot(new Complex(-1, -epsilon))
  const onCut = squareRoot(new Complex(-1, 0))

  assert.ok(aboveCut.imaginary > 0)
  assert.ok(belowCut.imaginary < 0)
  assert.ok(onCut.imaginary > 0)
  close(aboveCut.real, epsilon / 2, 1e-8)
  close(belowCut.real, epsilon / 2, 1e-8)
})

test('tangent(z) * cosine(z) = sine(z), away from poles', () => {
  for (const z of [new Complex(0.2, -0.3), new Complex(0.7, 0), new Complex(0, 0.5)]) {
    closeComplex(tangent(z).multiply(cosine(z)), sine(z))
  }
})

test('exp(ln(z)) = z away from the logarithm branch cut', () => {
  for (const z of [new Complex(1, 1), new Complex(3, 0), new Complex(0, -2)]) {
    closeComplex(exponential(naturalLogarithm(z)), z)
  }
})

test('squareRoot(z)^2 = z for representative values including the branch cut', () => {
  for (const z of [
    new Complex(3, 4),
    new Complex(4, 0),
    new Complex(-4, 0),
    new Complex(0, -4),
    new Complex(0, 0),
  ]) {
    closeComplex(squareRoot(z).multiply(squareRoot(z)), z)
  }
})

test('logarithm magnitude calculation remains finite for large finite components', () => {
  const result = naturalLogarithm(new Complex(1e308, 1e308))
  assert.ok(Number.isFinite(result.real))
  close(result.real, Math.log(1e308) + Math.log(Math.sqrt(2)))
})

test('hyperbolic sine and cosine use the standard complex identities', () => {
  closeComplex(hyperbolicSine(new Complex(0, 0)), new Complex(0, 0))
  closeComplex(hyperbolicSine(new Complex(0, 1)), new Complex(0, Math.sin(1)))
  closeComplex(hyperbolicSine(new Complex(1, 0)), new Complex(Math.sinh(1), 0))
  closeComplex(hyperbolicCosine(new Complex(0, 0)), new Complex(1, 0))
  closeComplex(hyperbolicCosine(new Complex(0, Math.PI)), new Complex(-1, 0))
  closeComplex(hyperbolicCosine(new Complex(1, 0)), new Complex(Math.cosh(1), 0))
})

test('hyperbolic tangent handles ordinary, large, and pole inputs', () => {
  closeComplex(hyperbolicTangent(new Complex(0, 0)), new Complex(0, 0))
  closeComplex(hyperbolicTangent(new Complex(0, 1)), new Complex(0, Math.tan(1)))
  closeComplex(hyperbolicTangent(new Complex(400, 0)), new Complex(1, 0))
  closeComplex(hyperbolicTangent(new Complex(-400, 0.3)), new Complex(-1, 0))
  assert.throws(() => hyperbolicTangent(new Complex(0, Math.PI / 2)), /imaginary-axis poles/)
})

test('inverse trigonometric functions use their principal values', () => {
  closeComplex(inverseSine(new Complex(0, 0)), new Complex(0, 0))
  closeComplex(inverseSine(new Complex(1, 0)), new Complex(Math.PI / 2, 0))
  closeComplex(inverseSine(new Complex(0, 1)), new Complex(0, Math.asinh(1)))
  closeComplex(inverseCosine(new Complex(1, 0)), new Complex(0, 0))
  closeComplex(inverseCosine(new Complex(0, 0)), new Complex(Math.PI / 2, 0))
  closeComplex(inverseCosine(new Complex(-1, 0)), new Complex(Math.PI, 0))
  closeComplex(inverseTangent(new Complex(0, 0)), new Complex(0, 0))
  closeComplex(inverseTangent(new Complex(1, 0)), new Complex(Math.PI / 4, 0))
  assert.throws(() => inverseTangent(new Complex(0, 1)), /Cannot divide by zero/)
})

test('inverse trigonometric functions round-trip away from their branch cuts', () => {
  for (const z of [new Complex(0.2, 0.3), new Complex(-0.4, 0.1), new Complex(1.2, 0.4)]) {
    closeComplex(sine(inverseSine(z)), z, 1e-9)
    closeComplex(cosine(inverseCosine(z)), z, 1e-9)
    closeComplex(tangent(inverseTangent(z)), z, 1e-9)
  }
})

test('principal arcsine selects opposite boundary values on the positive real cut', () => {
  const epsilon = 1e-8
  const above = inverseSine(new Complex(2, epsilon))
  const below = inverseSine(new Complex(2, -epsilon))
  close(above.real, Math.PI / 2, epsilon)
  close(below.real, Math.PI / 2, epsilon)
  assert.ok(above.imaginary > 0)
  assert.ok(below.imaginary < 0)
})

test('magnitude and argument return real-valued Complex results', () => {
  closeComplex(magnitude(new Complex(3, 4)), new Complex(5, 0))
  closeComplex(argument(new Complex(0, 1)), new Complex(Math.PI / 2, 0))
  closeComplex(argument(new Complex(-1, 0)), new Complex(Math.PI, 0))
  assert.throws(() => argument(new Complex(0, 0)), /argument of zero is undefined/)
})
