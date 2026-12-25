import { describe, expect, it } from 'vitest'
import { corrugatedGeometry } from '../src/components/three/geometry'

describe('corrugated solid', () => {
  it('has a closed mesh with each edge shared by two faces', () => {
    const geometry = corrugatedGeometry()
    const index = geometry.index!
    const edges = new Map<string, number>()
    for (let i = 0; i < index.count; i += 3) {
      const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
      triangle.forEach((a, j) => {
        const b = triangle[(j + 1) % 3]
        const key = [a, b].sort((a, b) => a - b).join(':')
        edges.set(key, (edges.get(key) ?? 0) + 1)
      })
    }
    expect([...edges.values()].every(count => count === 2)).toBe(true)
    expect([...geometry.getAttribute('normal').array].every(Number.isFinite)).toBe(true)
    geometry.dispose()
  })
})
