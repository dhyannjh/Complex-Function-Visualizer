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

export interface SweptSurfaceGeometryResult {
  geometry: BufferGeometry
  clippedSamples: number
  invalidSamples: number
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

/** Builds the surface swept by all fixed-Im(z) curves, clipped to the output box. */
export function createSweptSurfaceGeometry(
  fn: ComplexFunction,
  realMin: number,
  realMax: number,
  imaginaryMin: number,
  imaginaryMax: number,
  outputLimit: number,
): SweptSurfaceGeometryResult {
  const realIntervals = Math.min(160, Math.max(8, Math.ceil((realMax - realMin) * 8)))
  const imaginaryIntervals = Math.min(320, Math.max(8, Math.ceil((imaginaryMax - imaginaryMin) * 8)))
  const columnCount = realIntervals + 1
  const rowCount = imaginaryIntervals + 1
  const vertexCount = columnCount * rowCount
  const positions = new Float32Array(vertexCount * 3)
  const valid = new Uint8Array(vertexCount)
  const indices: number[] = []
  let clippedSamples = 0
  let invalidSamples = 0

  for (let row = 0; row < rowCount; row += 1) {
    const imaginary = imaginaryMin + ((imaginaryMax - imaginaryMin) * row) / imaginaryIntervals
    for (let column = 0; column < columnCount; column += 1) {
      const real = realMin + ((realMax - realMin) * column) / realIntervals
      const index = row * columnCount + column
      const offset = index * 3
      positions[offset] = real
      try {
        const output: unknown = fn(new Complex(real, imaginary))
        if (!(output instanceof Complex) || !Number.isFinite(output.real) || !Number.isFinite(output.imaginary)) {
          invalidSamples += 1
          continue
        }
        if (Math.abs(output.real) > outputLimit || Math.abs(output.imaginary) > outputLimit) {
          clippedSamples += 1
          continue
        }
        valid[index] = 1
        positions[offset + 1] = output.real
        positions[offset + 2] = output.imaginary
      } catch {
        invalidSamples += 1
      }
    }
  }

  for (let row = 0; row < rowCount - 1; row += 1) {
    for (let column = 0; column < columnCount - 1; column += 1) {
      const topLeft = row * columnCount + column
      const topRight = topLeft + 1
      const bottomLeft = topLeft + columnCount
      const bottomRight = bottomLeft + 1
      if (!valid[topLeft] || !valid[topRight] || !valid[bottomLeft] || !valid[bottomRight]) continue
      indices.push(topLeft, topRight, bottomLeft, topRight, bottomRight, bottomLeft)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return { geometry, clippedSamples, invalidSamples }
}
