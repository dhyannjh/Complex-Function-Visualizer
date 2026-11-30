import { Complex } from './Complex.ts'

/** Returns z squared, using Complex's existing integer exponentiation. */
export function square(z: Complex): Complex {
  return z.pow(2)
}

/** Returns z cubed, using Complex's existing integer exponentiation. */
export function cube(z: Complex): Complex {
  return z.pow(3)
}

/** Computes e^z from Euler's formula: e^x(cos(y) + i sin(y)). */
export function exponential(z: Complex): Complex {
  const scale = Math.exp(z.real)
  return new Complex(scale * Math.cos(z.imaginary), scale * Math.sin(z.imaginary))
}

/** Computes sin(x + iy) = sin(x)cosh(y) + i cos(x)sinh(y). */
export function sine(z: Complex): Complex {
  return new Complex(
    Math.sin(z.real) * Math.cosh(z.imaginary),
    Math.cos(z.real) * Math.sinh(z.imaginary),
  )
}

/** Computes cos(x + iy) = cos(x)cosh(y) - i sin(x)sinh(y). */
export function cosine(z: Complex): Complex {
  return new Complex(
    Math.cos(z.real) * Math.cosh(z.imaginary),
    -Math.sin(z.real) * Math.sinh(z.imaginary),
  )
}

/** Returns 1/z, using Complex's existing division and zero check. */
export function reciprocal(z: Complex): Complex {
  return new Complex(1, 0).divide(z)
}
