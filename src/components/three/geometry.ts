import { BufferGeometry, Float32BufferAttribute } from 'three'

// Closed corrugated solid. Dimensions describe an illustration, not a saleable specification.
export function corrugatedGeometry(width = 3.8, length = 2.6, thickness = 0.045) {
  const segments = 144
  const positions: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  const height = (x: number) => Math.cos((x / width) * Math.PI * 16) * 0.075
  for (let surface = 0; surface < 2; surface++) {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i <= segments; i++) {
        const x = (i / segments - 0.5) * width
        positions.push(x, height(x) + (surface === 0 ? thickness / 2 : -thickness / 2), (row - 0.5) * length)
        uv.push(i / segments, row)
      }
    }
  }
  const rowSize = segments + 1
  const bottom = rowSize * 2
  for (let i = 0; i < segments; i++) {
    const a = i, b = i + rowSize, c = i + bottom, d = b + bottom
    indices.push(a, b, a + 1, a + 1, b, b + 1)
    indices.push(c, c + 1, d, c + 1, d + 1, d)
    indices.push(a, a + 1, c, a + 1, c + 1, c)
    indices.push(b, d, b + 1, b + 1, d, d + 1)
  }
  indices.push(0, bottom, rowSize, rowSize, bottom, bottom + rowSize)
  const e = segments
  indices.push(e, e + rowSize, e + bottom, e + rowSize, e + rowSize + bottom, e + bottom)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
