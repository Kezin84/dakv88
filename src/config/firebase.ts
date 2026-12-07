import { initializeApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'
import { getAuth } from 'firebase/auth'
import { getStorage } from 'firebase/storage'
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics'

export const FIREBASE_DATABASE_URL =
  'https://dakv88-8fd48-default-rtdb.asia-southeast1.firebasedatabase.app'

export const firebaseConfig = {
  apiKey: 'AIzaSyBKv3TKiPmagDNFGNoH_TmEp8qJlCSDDqY',
  authDomain: 'dakv88-8fd48.firebaseapp.com',
  databaseURL: FIREBASE_DATABASE_URL,
  projectId: 'dakv88-8fd48',
  storageBucket: 'dakv88-8fd48.firebasestorage.app',
  messagingSenderId: '1078190654818',
  appId: '1:1078190654818:web:a1dcf7aafe94d1743c183b',
  measurementId: 'G-CNJL1K2KGT',
}

export const firebaseApp = initializeApp(firebaseConfig)
export const db = getDatabase(firebaseApp)
export const auth = getAuth(firebaseApp)
export const storage = getStorage(firebaseApp)

export let analytics: Analytics | null = null

if (typeof window !== 'undefined') {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(firebaseApp)
      }
    })
    .catch(() => {
      // Ignore analytics init failures in restricted environments
    })
}
