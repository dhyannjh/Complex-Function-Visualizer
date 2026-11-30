import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from './Complex.ts'
import { cosine, exponential, reciprocal, sine } from './ComplexFunctions.ts'

const closeComplex = (actual: Complex, expected: Complex, tolerance = 1e-10) => {
  assert.ok(
    Math.abs(actual.real - expected.real) <= tolerance,
    `expected real part ${actual.real} to be within ${tolerance} of ${expected.real}`,
  )
  assert.ok(
    Math.abs(actual.imaginary - expected.imaginary) <= tolerance,
    `expected imaginary part ${actual.imaginary} to be within ${tolerance} of ${expected.imaginary}`,
  )
}

const identityInputs = [
  new Complex(0, 0),
  new Complex(0.3, -0.7),
  new Complex(-0.5, 0.25),
]

test('sin(z)^2 + cos(z)^2 = 1 for representative complex inputs', () => {
  for (const z of identityInputs) {
    const result = sine(z).multiply(sine(z)).add(cosine(z).multiply(cosine(z)))
    closeComplex(result, new Complex(1, 0))
  }
})

test('exp(z + w) = exp(z) * exp(w) for representative complex inputs', () => {
  const pairs = [
    [new Complex(0, 0), new Complex(0.2, -0.4)],
    [new Complex(0.3, -0.7), new Complex(-0.2, 0.4)],
    [new Complex(-0.5, 0.25), new Complex(0.1, 0.3)],
  ]

  for (const [z, w] of pairs) {
    const left = exponential(z.add(w))
    const right = exponential(z).multiply(exponential(w))
    closeComplex(left, right)
  }
})

test('conjugate(exp(z)) = exp(conjugate(z))', () => {
  for (const z of identityInputs) {
    closeComplex(exponential(z).conjugate(), exponential(z.conjugate()))
  }
})

test('z * reciprocal(z) = 1 for nonzero representative inputs', () => {
  const nonzeroInputs = [new Complex(2, 0), new Complex(0, 2), ...identityInputs.slice(1)]

  for (const z of nonzeroInputs) {
    closeComplex(z.multiply(reciprocal(z)), new Complex(1, 0))
  }
})
