/** An immutable complex number: real + imaginary * i. */
export class Complex {
  readonly real: number
  readonly imaginary: number

  constructor(real: number, imaginary: number) {
    if (!Number.isFinite(real) || !Number.isFinite(imaginary)) {
      throw new RangeError('Complex components must be finite numbers.')
    }

    this.real = real
    this.imaginary = imaginary
  }

  add(other: Complex): Complex {
    return new Complex(this.real + other.real, this.imaginary + other.imaginary)
  }

  subtract(other: Complex): Complex {
    return new Complex(this.real - other.real, this.imaginary - other.imaginary)
  }

  multiply(other: Complex): Complex {
    return new Complex(
      this.real * other.real - this.imaginary * other.imaginary,
      this.real * other.imaginary + this.imaginary * other.real,
    )
  }

  divide(other: Complex): Complex {
    if (other.real === 0 && other.imaginary === 0) {
      throw new RangeError('Cannot divide by zero.')
    }

    // Scale numerator and denominator before taking products so the common
    // formula doesn't overflow for large components or underflow for tiny ones.
    const numeratorScale = Math.max(Math.abs(this.real), Math.abs(this.imaginary))
    if (numeratorScale === 0) return new Complex(0, 0)

    const denominatorScale = Math.max(Math.abs(other.real), Math.abs(other.imaginary))
    const a = this.real / numeratorScale
    const b = this.imaginary / numeratorScale
    const c = other.real / denominatorScale
    const d = other.imaginary / denominatorScale
    const denominator = c * c + d * d
    const scale = numeratorScale / denominatorScale

    return new Complex(
      ((a * c + b * d) / denominator) * scale,
      ((b * c - a * d) / denominator) * scale,
    )
  }

  magnitude(): number {
    return Math.hypot(this.real, this.imaginary)
  }

  argument(): number {
    if (this.real === 0 && this.imaginary === 0) {
      throw new RangeError('The argument of zero is undefined.')
    }

    return Math.atan2(this.imaginary, this.real)
  }

  conjugate(): Complex {
    return new Complex(this.real, -this.imaginary)
  }

  /** Raises this number to a safe integer power, including negative powers. */
  pow(exponent: number): Complex {
    if (!Number.isSafeInteger(exponent)) {
      throw new RangeError('Exponent must be a safe integer.')
    }

    if (exponent < 0) {
      return new Complex(1, 0).divide(this.pow(-exponent))
    }

    let result = new Complex(1, 0)
    let factor = new Complex(this.real, this.imaginary)
    let remaining = exponent

    // Repeated squaring computes integer powers in logarithmic multiplications.
    while (remaining > 0) {
      if (remaining % 2 === 1) result = result.multiply(factor)
      remaining = Math.floor(remaining / 2)
      if (remaining > 0) factor = factor.multiply(factor)
    }

    return result
  }
}
