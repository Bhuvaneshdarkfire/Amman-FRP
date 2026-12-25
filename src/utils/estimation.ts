import { z } from 'zod'
const optionalNumber = z.preprocess(
  (value) =>
    value === '' || value === null || value === undefined ? undefined : value,
  z.coerce.number().positive().max(100000).optional(),
)
export const estimationSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(100),
  phone: z
    .string()
    .trim()
    .regex(
      /^(?:\+?91[\s-]?)?[6-9]\d{9}$/,
      'Enter a valid Indian mobile number.',
    ),
  product: z.enum(['FRP Roofing Sheets', 'FRP Doors', 'FRP Linings']),
  location: z.string().trim().min(2, 'Enter your project location.').max(120),
  projectType: z.string().max(100).optional(),
  quantity: z.preprocess(
    (value) =>
      value === '' || value === null || value === undefined ? undefined : value,
    z.coerce.number().int().min(1).optional(),
  ),
  length: optionalNumber,
  width: optionalNumber,
  area: z.preprocess(
    (value) =>
      value === '' || value === null || value === undefined ? undefined : value,
    z.coerce.number().positive().max(1000000).optional(),
  ),
  unit: z.enum(['ft', 'm', 'mm']).default('m'),
  color: z.string().max(100).optional(),
  profile: z.string().max(100).optional(),
  surfaceType: z.string().max(150).optional(),
  application: z.string().max(200).optional(),
  environment: z.string().max(200).optional(),
  requirements: z.string().max(1500).optional(),
})
