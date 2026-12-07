import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from './firebase'

const DEFAULT_ALLOWED_ADMIN_EMAILS = [
  'nguyenvodinhanhpy@gmail.com',
  'nguyenvodinhanh@gmail.com',
  'anh.nvd@gmail.com',
  'bazoka24101973@gmail.com',
]

function parseAllowedAdminEmails(): string[] {
  const raw = String(import.meta.env.VITE_ADMIN_EMAILS || '').trim()
  if (!raw) return DEFAULT_ALLOWED_ADMIN_EMAILS
  const list = raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
  return list.length ? list : DEFAULT_ALLOWED_ADMIN_EMAILS
}

export const ALLOWED_ADMIN_EMAILS: string[] = parseAllowedAdminEmails()

export interface AdminUserSession {
  uid: string
  email: string
  displayName: string
  photoURL: string
  provider: 'google' | 'password'
}

export interface AdminLoginResult {
  success: boolean
  user?: AdminUserSession
  code?: string
  cancelled?: boolean
  message?: string
}

export function isAllowedAdminEmail(email?: string | null): boolean {
  const normalized = String(email || '').trim().toLowerCase()
  return Boolean(normalized && ALLOWED_ADMIN_EMAILS.includes(normalized))
}

function toAdminSession(fbUser: User, provider: 'google' | 'password' = 'google'): AdminUserSession {
  const email = String(fbUser.email || '').trim().toLowerCase()
  return {
    uid: fbUser.uid,
    email,
    displayName: fbUser.displayName || 'Admin DAKV88',
    photoURL: fbUser.photoURL || '',
    provider,
  }
}

function saveSessionStorage(session: AdminUserSession | null) {
  try {
    if (session) {
      localStorage.setItem('dakv88_admin_user', JSON.stringify(session))
    } else {
      localStorage.removeItem('dakv88_admin_user')
    }
  } catch {
    // Ignore storage errors
  }
}

let authReadyPromise: Promise<User | null> | null = null

export function waitForFirebaseAuth(): Promise<User | null> {
  if (!authReadyPromise) {
    authReadyPromise = new Promise<User | null>((resolve) => {
      const unsubscribe = onAuthStateChanged(
        auth,
        (user) => {
          unsubscribe()
          resolve(user || null)
        },
        () => {
          unsubscribe()
          resolve(null)
        },
      )
    })
  }
  return authReadyPromise.then(() => auth.currentUser || null)
}

export async function logoutAdminFirebase(): Promise<{ success: true }> {
  saveSessionStorage(null)
  try {
    await signOut(auth)
  } catch {
    // Ignore sign-out errors
  }
  return { success: true }
}

export async function getAuthorizedAdminUser(): Promise<AdminUserSession | null> {
  const fbUser = await waitForFirebaseAuth()
  if (!fbUser) {
    saveSessionStorage(null)
    return null
  }
  if (!isAllowedAdminEmail(fbUser.email)) {
    await logoutAdminFirebase()
    return null
  }
  const providerId = fbUser.providerData?.[0]?.providerId === 'password' ? 'password' : 'google'
  const session = toAdminSession(fbUser, providerId)
  saveSessionStorage(session)
  return session
}

export function subscribeAdminAuthState(
  callback: (session: AdminUserSession | null) => void,
): () => void {
  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      saveSessionStorage(null)
      callback(null)
      return
    }
    if (!isAllowedAdminEmail(fbUser.email)) {
      await logoutAdminFirebase()
      callback(null)
      return
    }
    const providerId = fbUser.providerData?.[0]?.providerId === 'password' ? 'password' : 'google'
    const session = toAdminSession(fbUser, providerId)
    saveSessionStorage(session)
    callback(session)
  })
}

export async function loginWithGoogleFirebase(): Promise<AdminLoginResult> {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })

  try {
    const result = await signInWithPopup(auth, provider)
    const fbUser = result.user
    const email = String(fbUser?.email || '').trim().toLowerCase()

    if (!isAllowedAdminEmail(email)) {
      await logoutAdminFirebase()
      return {
        success: false,
        code: 'auth/unauthorized-email',
        message: `Email ${email || '(không xác định)'} không có quyền truy cập quản trị DAKV88.`,
      }
    }

    const session = toAdminSession(fbUser, 'google')
    saveSessionStorage(session)
    return { success: true, user: session }
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string }
    const code = String(error?.code || '')
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { success: false, cancelled: true, code, message: 'Bạn đã đóng cửa sổ đăng nhập Google.' }
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        success: false,
        code,
        message: 'Chưa bật Google Sign-In trong Firebase Console → Authentication → Sign-in method.',
      }
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        success: false,
        code,
        message: 'Tên miền hiện tại chưa được thêm vào Authorized domains trong Firebase Authentication.',
      }
    }
    return {
      success: false,
      code,
      message: error?.message || 'Đăng nhập Google thất bại. Vui lòng thử lại.',
    }
  }
}

export async function loginWithEmailPasswordFirebase(
  emailInput: string,
  passwordInput: string,
): Promise<AdminLoginResult> {
  const email = String(emailInput || '').trim().toLowerCase()
  const password = String(passwordInput || '')
  if (!email || !password) {
    return { success: false, message: 'Vui lòng nhập đầy đủ email và mật khẩu.' }
  }
  if (!isAllowedAdminEmail(email)) {
    return {
      success: false,
      code: 'auth/unauthorized-email',
      message: `Email ${email} không nằm trong danh sách quản trị được cấp quyền.`,
    }
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    const session = toAdminSession(cred.user, 'password')
    saveSessionStorage(session)
    return { success: true, user: session }
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string }
    const code = String(error?.code || '')
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return { success: false, code, message: 'Email hoặc mật khẩu chưa chính xác.' }
    }
    return {
      success: false,
      code,
      message: error?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại.',
    }
  }
}
