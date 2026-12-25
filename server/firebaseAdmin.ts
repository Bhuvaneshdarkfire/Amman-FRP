import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

function firebaseAdminApp() {
  if (getApps().length) return getApps()[0]
  const projectId = process.env.FIREBASE_PROJECT_ID
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  if (projectId && privateKey && clientEmail)
    return initializeApp({
      credential: cert({ projectId, privateKey, clientEmail }),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    })
  return initializeApp({
    credential: applicationDefault(),
    projectId,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  })
}
const app = firebaseAdminApp()
export const adminAuth = getAuth(app)
export const adminDb = getFirestore(app)
export const getAdminBucket = () => getStorage(app).bucket()
export function json(res: any, status: number, body: unknown) {
  res
    .status(status)
    .setHeader('Content-Type', 'application/json; charset=utf-8')
    .setHeader('Cache-Control', 'no-store')
    .json(body)
}
export async function requireAdmin(req: any) {
  const token = String(req.headers.authorization ?? '').replace(
    /^Bearer\s+/i,
    '',
  )
  if (!token) return null
  try {
    const decoded = await adminAuth.verifyIdToken(token, true)
    return decoded.admin === true ? decoded : null
  } catch {
    return null
  }
}
