import { describe, expect, it } from 'vitest'
import { areaInSquareMetres, buildWhatsAppMessage, buildWhatsAppUrl } from '../src/utils/whatsapp'
import { estimationSchema } from '../src/utils/estimation'
import { hasValidImageSignature, parseDriveUrl } from '../src/utils/drive'

describe('estimation calculations',()=>{
 it('converts feet and millimetres to square metres and multiplies quantity',()=>{
  expect(areaInSquareMetres(10,10,1,'ft')).toBeCloseTo(9.2903,3)
  expect(areaInSquareMetres(2000,1000,2,'mm')).toBeCloseTo(4)
  expect(areaInSquareMetres(2,3,4,'m')).toBe(24)
 })
 it('validates an Indian contact number and required project details',()=>{
  const data={name:'Asha Kumar',phone:'+91 9876543210',product:'FRP Roofing Sheets',location:'Chennai',unit:'ft',quantity:'2'}
  expect(estimationSchema.safeParse(data).success).toBe(true)
  expect(estimationSchema.safeParse({...data,phone:'123'}).success).toBe(false)
  expect(estimationSchema.safeParse({...data,name:'A'}).success).toBe(false)
 })
 it('allows empty optional dimensions without treating them as zero',()=>{
  const result=estimationSchema.safeParse({name:'Asha Kumar',phone:'9876543210',product:'FRP Doors',location:'Chennai',length:'',width:'',quantity:''})
  expect(result.success).toBe(true)
  if(result.success) expect(result.data.length).toBeUndefined()
 })
})
describe('WhatsApp enquiry generation',()=>{
 const data={name:'Ravi & Co',phone:'+91 9876543210',product:'FRP Roofing Sheets' as const,location:'Chennai',length:10,width:8,unit:'ft' as const,area:7.43,quantity:2}
 it('encodes the prefilled business enquiry without sending it',()=>{
  const url=buildWhatsAppUrl(data);expect(url.startsWith('https://wa.me/919345988469?text=')).toBe(true)
  expect(decodeURIComponent(url.split('text=')[1])).toContain('Ravi & Co')
  expect(buildWhatsAppMessage(data)).toContain('Please provide the available product options')
 })
 it('omits empty optional message lines',()=>{
  const msg=buildWhatsAppMessage({name:'Ravi',phone:'9876543210',product:'FRP Doors',location:'Pune'})
  expect(msg).not.toContain('undefined');expect(msg).not.toContain('Additional Requirements:')
 })
 it('does not leak roofing-only fields into a lining enquiry',()=>{
  const msg=buildWhatsAppMessage({...data,product:'FRP Linings',profile:'Corrugated',color:'Blue',surfaceType:'Tank'})
  expect(msg).toContain('Surface or Equipment: Tank')
  expect(msg).not.toContain('Length:')
  expect(msg).not.toContain('Width:')
  expect(msg).not.toContain('Roofing sheet profile:')
 })
})
describe('Google Drive media validation helpers',()=>{
 it('extracts a supported file id and resource key, rejecting arbitrary hosts',()=>{
  expect(parseDriveUrl('https://drive.google.com/file/d/abcdefghijk_123/view?resourcekey=key1')).toEqual({id:'abcdefghijk_123',resourceKey:'key1'})
  expect(parseDriveUrl('https://example.com/file/d/abcdefghijk123/view')).toBeNull()
  expect(parseDriveUrl('https://drive.google.com/open?id=short')).toBeNull()
 })
 it('checks actual common raster image signatures',()=>{
  expect(hasValidImageSignature(Uint8Array.from([137,80,78,71,13,10,26,10]),'image/png')).toBe(true)
  expect(hasValidImageSignature(Uint8Array.from([0,0,0,0]),'image/png')).toBe(false)
  expect(hasValidImageSignature(new Uint8Array(),'image/png')).toBe(false)
  expect(hasValidImageSignature(Uint8Array.from([137,80]),'image/png')).toBe(false)
 })
})
