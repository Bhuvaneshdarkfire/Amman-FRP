import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

const projectId=process.env.FIREBASE_PROJECT_ID
const clientEmail=process.env.FIREBASE_CLIENT_EMAIL
const privateKey=process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g,'\n')
if(!projectId)throw new Error('FIREBASE_PROJECT_ID is required.')
if(!getApps().length)initializeApp({credential:clientEmail&&privateKey?cert({projectId,clientEmail,privateKey}):applicationDefault(),projectId})
const email=process.argv[2]
if(!email)throw new Error('Usage: npm run create-admin -- admin@example.com (create the Auth user first in Firebase Console)')
const auth=getAuth();const user=await auth.getUserByEmail(email);await auth.setCustomUserClaims(user.uid,{...user.customClaims,admin:true});console.log(`Admin claim assigned to ${email} (${user.uid}). Ask the user to sign out and back in to refresh the ID token.`)
