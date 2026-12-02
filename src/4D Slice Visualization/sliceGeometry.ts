import {
  BufferGeometry,
  Float32BufferAttribute,
} from 'three'
import { Complex } from '../math/Complex.ts'
import type { ComplexFunction } from '../math/ComplexSampler.ts'
import { colorForComplexOutput } from '../visualization/3d/phaseColor.ts'

export interface SliceSample {
  realInput: number
  output: Complex | null
}

export interface SliceGeometryResult {
  geometry: BufferGeometry
  samples: SliceSample[]
  invalidCount: number
}

/** Samples one fixed-imaginary-input line, then embeds (x, u, v) in 3D. */
export function createSliceGeometry(
  fn: ComplexFunction,
  imaginaryInput: number,
  realMin = -2,
  realMax = 2,
): SliceGeometryResult {
  const sampleCount = Math.min(2001, Math.max(2, Math.ceil((realMax - realMin) * 40) + 1))
  const samples: SliceSample[] = []
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  let invalidCount = 0
  let previousValidIndex = -1

  for (let index = 0; index < sampleCount; index += 1) {
    const realInput = realMin + ((realMax - realMin) * index) / (sampleCount - 1)
    let output: Complex | null = null

    try {
      const result: unknown = fn(new Complex(realInput, imaginaryInput))
      if (result instanceof Complex && Number.isFinite(result.real) && Number.isFinite(result.imaginary)) {
        output = result
      }
    } catch {
      // Undefined points are kept in the sample list and split the plotted curve.
    }

    samples.push({ realInput, output })
    if (!output) {
      invalidCount += 1
      previousValidIndex = -1
      continue
    }

    positions.push(realInput, output.real, output.imaginary)
    const color = colorForComplexOutput(output)
    colors.push(color.r, color.g, color.b)
    const vertexIndex = positions.length / 3 - 1
    if (previousValidIndex >= 0) indices.push(previousValidIndex, vertexIndex)
    previousValidIndex = vertexIndex
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  return { geometry, samples, invalidCount }
}
