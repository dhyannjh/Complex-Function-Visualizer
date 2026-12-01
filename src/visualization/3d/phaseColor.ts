import { Color } from 'three'
import { Complex } from '../../math/Complex.ts'

const ZERO_OUTPUT_COLOR = new Color('#858684')

/** Maps complex phase around a cyclic hue wheel; zero gets a neutral color. */
export function colorForComplexOutput(value: Complex): Color {
  if (value.real === 0 && value.imaginary === 0) return ZERO_OUTPUT_COLOR.clone()

  const phase = value.argument()
  const hue = (phase + Math.PI) / (2 * Math.PI)
  return new Color().setHSL(hue, 0.82, 0.58)
}
