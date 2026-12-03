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

/** Computes sinh(x + iy) = sinh(x)cos(y) + i cosh(x)sin(y). */
export function hyperbolicSine(z: Complex): Complex {
  return new Complex(
    Math.sinh(z.real) * Math.cos(z.imaginary),
    Math.cosh(z.real) * Math.sin(z.imaginary),
  )
}

/** Computes cosh(x + iy) = cosh(x)cos(y) + i sinh(x)sin(y). */
export function hyperbolicCosine(z: Complex): Complex {
  return new Complex(
    Math.cosh(z.real) * Math.cos(z.imaginary),
    Math.sinh(z.real) * Math.sin(z.imaginary),
  )
}

/**
 * Computes tan(z) = sin(z) / cos(z). Real-axis poles are detected with a small
 * floating-point tolerance because Math.cos(pi / 2) is not exactly zero.
 */
export function tangent(z: Complex): Complex {
  if (z.imaginary === 0) {
    const nearestPoleIndex = Math.round((z.real - Math.PI / 2) / Math.PI)
    const nearestPole = Math.PI / 2 + nearestPoleIndex * Math.PI
    const poleTolerance = 4 * Number.EPSILON * Math.max(1, Math.abs(z.real))

    if (Math.abs(z.real - nearestPole) <= poleTolerance) {
      throw new RangeError('Tangent is undefined at its real-axis poles.')
    }
  }

  if (Math.abs(z.imaginary) > 20) {
    // Scale the double-angle identity by exp(-2|y|) so cosh(2y) and
    // sinh(2y) never need to be formed at very large imaginary inputs.
    const sineX = Math.sin(z.real)
    const cosineX = Math.cos(z.real)
    const sineDoubleAngle = 2 * sineX * cosineX
    const cosineDoubleAngle = cosineX * cosineX - sineX * sineX
    const decay = Math.exp(-2 * Math.abs(z.imaginary))
    const denominator = 1 + 2 * cosineDoubleAngle * decay + decay * decay

    return new Complex(
      (2 * sineDoubleAngle * decay) / denominator,
      (Math.sign(z.imaginary) * (1 - decay * decay)) / denominator,
    )
  }

  return sine(z).divide(cosine(z))
}

/**
 * Computes tanh(z). The scaled double-angle form avoids overflow for large
 * real parts; poles on the imaginary axis are detected within roundoff.
 */
export function hyperbolicTangent(z: Complex): Complex {
  if (z.real === 0) {
    const nearestPoleIndex = Math.round((z.imaginary - Math.PI / 2) / Math.PI)
    const nearestPole = Math.PI / 2 + nearestPoleIndex * Math.PI
    const poleTolerance = 4 * Number.EPSILON * Math.max(1, Math.abs(z.imaginary))
    if (Math.abs(z.imaginary - nearestPole) <= poleTolerance) {
      throw new RangeError('Hyperbolic tangent is undefined at its imaginary-axis poles.')
    }
  }

  if (Math.abs(z.real) > 20) {
    const decay = Math.exp(-2 * Math.abs(z.real))
    const decaySquared = decay * decay
    const denominator = 1 + decaySquared + 2 * decay * Math.cos(2 * z.imaginary)
    return new Complex(
      (Math.sign(z.real) * (1 - decaySquared)) / denominator,
      (2 * decay * Math.sin(2 * z.imaginary)) / denominator,
    )
  }

  return hyperbolicSine(z).divide(hyperbolicCosine(z))
}

/**
 * Computes the principal logarithm with argument in (-pi, pi]. Its branch cut
 * is the negative real axis; points on that axis use argument +pi.
 */
export function naturalLogarithm(z: Complex): Complex {
  const scale = Math.max(Math.abs(z.real), Math.abs(z.imaginary))
  if (scale === 0) throw new RangeError('The logarithm of zero is undefined.')

  // Compute log(|z|) without first forming |z|, which can overflow for finite z.
  const logMagnitude = Math.log(scale) + Math.log(Math.hypot(z.real / scale, z.imaginary / scale))
  const rawArgument = z.argument()
  const principalArgument = rawArgument === -Math.PI ? Math.PI : rawArgument

  return new Complex(logMagnitude, principalArgument)
}

/**
 * Computes the principal square root. The branch cut is the negative real axis;
 * on that axis this convention selects the root with nonnegative imaginary part.
 */
export function squareRoot(z: Complex): Complex {
  if (z.real === 0 && z.imaginary === 0) return new Complex(0, 0)

  const scale = Math.max(Math.abs(z.real), Math.abs(z.imaginary))
  const normalizedMagnitude = Math.hypot(z.real / scale, z.imaginary / scale)
  const rootMagnitude = Math.sqrt(scale) * Math.sqrt(normalizedMagnitude)

  if (z.imaginary === 0 && z.real < 0) {
    return new Complex(0, rootMagnitude)
  }

  const normalizedReal = (z.real / scale) / normalizedMagnitude

  if (z.real >= 0) {
    const real = rootMagnitude * Math.sqrt((1 + normalizedReal) / 2)
    return new Complex(real, z.imaginary / (2 * real))
  }

  const imaginaryMagnitude = rootMagnitude * Math.sqrt((1 - normalizedReal) / 2)
  const imaginary = Math.sign(z.imaginary) * imaginaryMagnitude
  return new Complex(Math.abs(z.imaginary) / (2 * imaginaryMagnitude), imaginary)
}

/** Principal arcsine, cut along the real-axis rays (-∞, -1] and [1, ∞). */
export function inverseSine(z: Complex): Complex {
  const one = new Complex(1, 0)
  const imaginaryUnit = new Complex(0, 1)
  const root = squareRoot(one.subtract(z.multiply(z)))
  return new Complex(0, -1).multiply(naturalLogarithm(root.add(imaginaryUnit.multiply(z))))
}

/** Principal arccosine, defined as pi/2 minus the principal arcsine. */
export function inverseCosine(z: Complex): Complex {
  return new Complex(Math.PI / 2, 0).subtract(inverseSine(z))
}

/**
 * Principal arctangent. Its cuts run along the imaginary axis from ±i outward;
 * the principal logarithm determines the side values on those cuts.
 */
export function inverseTangent(z: Complex): Complex {
  const imaginaryUnit = new Complex(0, 1)
  const ratio = imaginaryUnit.add(z).divide(imaginaryUnit.subtract(z))
  return imaginaryUnit.multiply(naturalLogarithm(ratio)).multiply(new Complex(0.5, 0))
}

/** Returns the complex magnitude as a real-valued Complex result. */
export function magnitude(z: Complex): Complex {
  return new Complex(z.magnitude(), 0)
}

/** Returns the principal argument as a real-valued Complex result. */
export function argument(z: Complex): Complex {
  return new Complex(z.argument(), 0)
}

/** Returns 1/z, using Complex's existing division and zero check. */
export function reciprocal(z: Complex): Complex {
  return new Complex(1, 0).divide(z)
}
