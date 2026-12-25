export type ProjectEnquiry = {
  name: string
  phone: string
  product: 'FRP Roofing Sheets' | 'FRP Doors' | 'FRP Linings'
  location: string
  projectType?: string
  quantity?: number
  length?: number
  width?: number
  unit?: 'ft' | 'm' | 'mm'
  area?: number
  color?: string
  profile?: string
  surfaceType?: string
  application?: string
  environment?: string
  requirements?: string
}
export function areaInSquareMetres(
  length: number,
  width: number,
  quantity = 1,
  unit: 'ft' | 'm' | 'mm' = 'm',
) {
  const factor = unit === 'ft' ? 0.3048 : unit === 'mm' ? 0.001 : 1
  return length * factor * width * factor * quantity
}
export function buildWhatsAppMessage(d: ProjectEnquiry) {
  const lining = d.product === 'FRP Linings'
  const roof = d.product === 'FRP Roofing Sheets'
  const lines = [
    'Hello Amman FRP Roofings,',
    '',
    'I would like to request an estimation for my project.',
    '',
    'CUSTOMER DETAILS',
    `Name: ${d.name}`,
    `Mobile Number: ${d.phone}`,
    `Project Location: ${d.location}`,
    '',
    'PRODUCT REQUIREMENTS',
    `Product: ${d.product}`,
    d.projectType && `Project Type: ${d.projectType}`,
    d.quantity && `Quantity: ${d.quantity}`,
    roof && d.profile && `Roofing sheet profile: ${d.profile}`,
    !lining && d.length && `${roof ? 'Length' : 'Door height'}: ${d.length} ${d.unit ?? ''}`,
    !lining && d.width && `Width: ${d.width} ${d.unit ?? ''}`,
    !lining && (d.length || d.width) && `Measurement Unit: ${d.unit ?? ''}`,
    d.area && `Approximate Area: ${d.area.toFixed(2)} m²`,
    !lining && d.color && `Preferred Colour or Finish: ${d.color}`,
    lining && d.surfaceType && `Surface or Equipment: ${d.surfaceType}`,
    lining && d.application && `Intended Application: ${d.application}`,
    lining && d.environment && `Operating Environment: ${d.environment}`,
    d.requirements && `Additional Requirements: ${d.requirements}`,
    '',
    'Please provide the available product options and a suitable quotation.',
    '',
    'Thank you.',
  ]
  return lines
    .filter((line): line is string => typeof line === 'string')
    .join('\n')
}
export function buildWhatsAppUrl(data: ProjectEnquiry) {
  return `https://wa.me/919345988469?text=${encodeURIComponent(buildWhatsAppMessage(data))}`
}
