import assert from 'node:assert/strict'
import test from 'node:test'
import { Complex } from '../math/Complex.ts'
import { compileComplexExpression, parseComplexFunction } from './Parser.ts'

function close(actual: Complex, expectedReal: number, expectedImaginary = 0): void {
  assert.ok(Math.abs(actual.real - expectedReal) < 1e-10, `real part ${actual.real} differs from ${expectedReal}`)
  assert.ok(Math.abs(actual.imaginary - expectedImaginary) < 1e-10, `imaginary part ${actual.imaginary} differs from ${expectedImaginary}`)
}

test('parses arithmetic precedence, parentheses, unary signs, and implicit multiplication', () => {
  close(parseComplexFunction('-z^2 + 2(z + 1)')(new Complex(2, 0)), 2)
  close(parseComplexFunction('2z + 3i')(new Complex(1, 0)), 2, 3)
  close(parseComplexFunction('2^3^2')(new Complex(0, 0)), 512)
})

test('evaluates standard complex functions and constants', () => {
  close(parseComplexFunction('sin(pi/2)')(new Complex(0, 0)), 1)
  close(parseComplexFunction('exp(i*pi)')(new Complex(0, 0)), -1)
  close(parseComplexFunction('sqrt(-1)')(new Complex(0, 0)), 0, 1)
  close(parseComplexFunction('conj(z)')(new Complex(2, 3)), 2, -3)
})

test('parses hyperbolic, inverse trigonometric, magnitude, and argument functions', () => {
  close(parseComplexFunction('sinh(z)')(new Complex(0, 1)), 0, Math.sin(1))
  close(parseComplexFunction('cosh(z)')(new Complex(0, 0)), 1)
  close(parseComplexFunction('tanh(z)')(new Complex(0, 0)), 0)
  close(parseComplexFunction('asin(z)')(new Complex(1, 0)), Math.PI / 2)
  close(parseComplexFunction('acos(z)')(new Complex(1, 0)), 0)
  close(parseComplexFunction('atan(z)')(new Complex(1, 0)), Math.PI / 4)
  close(parseComplexFunction('abs(z)')(new Complex(3, 4)), 5)
  close(parseComplexFunction('arg(z)')(new Complex(0, 1)), Math.PI / 2)
})

test('supports principal complex powers and the compiled expression exposes its AST', () => {
  const expression = compileComplexExpression('z^(1/2)')
  close(expression.evaluate(new Complex(0, 1)), Math.SQRT1_2, Math.SQRT1_2)
  assert.equal(expression.source, 'z^(1/2)')
  assert.equal(expression.ast.type, 'binary')
})

test('reports malformed expressions and unknown names with source positions', () => {
  assert.throws(() => parseComplexFunction('z + * 2'), /Expected a number.*character 5/)
  assert.throws(() => parseComplexFunction('mystery(z)'), /Unknown function “mystery”/)
  assert.throws(() => parseComplexFunction('z + q'), /Unknown name “q”/)
  assert.throws(() => parseComplexFunction('sin(z'), /Expected “\)”/)
})

test('propagates domain errors from the existing complex math functions', () => {
  assert.throws(() => parseComplexFunction('1/z')(new Complex(0, 0)), /Cannot divide by zero/)
  assert.throws(() => parseComplexFunction('ln(z)')(new Complex(0, 0)), /logarithm of zero/)
})
