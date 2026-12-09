import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three'
import type { ComplexRegion, ComplexSampleGrid } from '../../math/ComplexSampler.ts'
import { colorForComplexOutput } from './phaseColor.ts'

export const DISPLAY_MAGNITUDE_LIMIT = 8
export const SURFACE_HEIGHT_SCALE = 0.42
export const MAGNITUDE_PHASE_DOMAIN: ComplexRegion = {
  real: { min: -2, max: 2 },
  imaginary: { min: -2, max: 2 },
}

export interface SurfaceGeometryResult {
  geometry: BufferGeometry
  invalidSamples: number
  clippedSamples: number
}

/** Converts the sampler's rectangular grid into a colored height surface. */
export function createSurfaceGeometry(grid: ComplexSampleGrid): SurfaceGeometryResult {
  const rowCount = grid.samples.length
  const columnCount = grid.samples[0]?.length ?? 0
  const vertexCount = rowCount * columnCount
  const positions = new Float32Array(vertexCount * 3)
  const colors = new Float32Array(vertexCount * 3)
  const isValid = new Uint8Array(vertexCount)
  let invalidSamples = 0
  let clippedSamples = 0

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
      const vertexIndex = rowIndex * columnCount + columnIndex
      const sample = grid.samples[rowIndex][columnIndex]
      const offset = vertexIndex * 3
      positions[offset] = sample.input.real
      positions[offset + 1] = sample.input.imaginary

      if (!sample.valid) {
        invalidSamples += 1
        colors[offset] = 0.28
        colors[offset + 1] = 0.31
        colors[offset + 2] = 0.37
        continue
      }

      isValid[vertexIndex] = 1
      const magnitude = sample.output.magnitude()
      if (magnitude > DISPLAY_MAGNITUDE_LIMIT) clippedSamples += 1
      positions[offset + 2] = Math.min(magnitude, DISPLAY_MAGNITUDE_LIMIT) * SURFACE_HEIGHT_SCALE

      const color = colorForComplexOutput(sample.output)
      colors[offset] = color.r
      colors[offset + 1] = color.g
      colors[offset + 2] = color.b
    }
  }

  const indices: number[] = []
  const addTriangleIfValid = (a: number, b: number, c: number) => {
    if (isValid[a] && isValid[b] && isValid[c]) indices.push(a, b, c)
  }

  for (let row = 0; row < rowCount - 1; row += 1) {
    for (let column = 0; column < columnCount - 1; column += 1) {
      const topLeft = row * columnCount + column
      const topRight = topLeft + 1
      const bottomLeft = topLeft + columnCount
      const bottomRight = bottomLeft + 1

      // Winding is chosen so an ordinary flat grid faces upward (+Y).
      addTriangleIfValid(topLeft, topRight, bottomLeft)
      addTriangleIfValid(topRight, bottomRight, bottomLeft)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

  return { geometry, invalidSamples, clippedSamples }
}
