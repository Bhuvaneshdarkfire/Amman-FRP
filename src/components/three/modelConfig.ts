// Colour choices shown on product models. Indicative only: confirm availability per product.
export const productColors = [
  { name: 'Gold', color: '#d4a017' },
  { name: 'Sky blue', color: '#1e96df' },
  { name: 'Ocean blue', color: '#1f5fa8' },
  { name: 'Navy blue', color: '#1b2f5e' },
  { name: 'Teal', color: '#0f8a8a' },
  { name: 'Leaf green', color: '#2f8f4e' },
  { name: 'Forest green', color: '#1f5a36' },
  { name: 'Brown', color: '#7a4a2a' },
  { name: 'Chocolate', color: '#4e2f1f' },
  { name: 'Brick red', color: '#a8392b' },
  { name: 'Maroon', color: '#6e1f2a' },
  { name: 'Orange', color: '#e8731c' },
  { name: 'Lilac', color: '#b49ad8' },
  { name: 'Cream', color: '#efe5c8' },
  { name: 'White', color: '#f4f4f1' },
  { name: 'Slate grey', color: '#69737f' },
  { name: 'Charcoal', color: '#33383f' },
  { name: 'Natural translucent', color: '#c9dcae', translucent: true },
] as const

export type ModelMode = 'roof' | 'layers' | 'translucent' | 'warehouse' | 'applications' | 'door' | 'lining'
export function modelMode(value: string): ModelMode {
  return ['layers', 'translucent', 'warehouse', 'applications', 'door', 'lining'].includes(value) ? value as ModelMode : 'roof'
}

export const modelNames: Record<ModelMode, string> = {
  roof: 'Corrugated roofing sheet', layers: 'Conceptual composite layers',
  translucent: 'Translucent roofing sheet', warehouse: 'Roofed industrial structure',
  applications: 'Architectural application', door: 'FRP door and frame', lining: 'FRP rectangular tank',
}
