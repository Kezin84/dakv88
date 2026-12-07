// Signed Cloudinary upload helper for Cloudflare Worker & Vite dev server (/api/cloudinary-sign)
// Pure WebCrypto SHA-1 — zero Node-only dependencies so it runs natively on Cloudflare Workers & Node 20+.

const DEFAULT_CLOUD_NAME = 'dsmtq5rbh'
const DEFAULT_API_KEY = '428442636194719'
const DEFAULT_FOLDER = 'dakv88'

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extraHeaders,
    },
  })
}

function sanitizeFolder(rawFolder) {
  const cleaned = String(rawFolder || DEFAULT_FOLDER)
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-zA-Z0-9_/-]/g, '')
  return cleaned || DEFAULT_FOLDER
}

async function sha1Hex(input) {
  const bytes = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-1', bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function createCloudinarySignaturePayload(body = {}, env = {}) {
  const cloudName = String(
    env.CLOUDINARY_CLOUD_NAME || env.VITE_CLOUDINARY_CLOUD_NAME || DEFAULT_CLOUD_NAME,
  ).trim()
  const apiKey = String(
    env.CLOUDINARY_API_KEY || env.VITE_CLOUDINARY_API_KEY || DEFAULT_API_KEY,
  ).trim()
  const apiSecret = String(env.CLOUDINARY_API_SECRET || '').trim()

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Thiếu biến môi trường CLOUDINARY_API_SECRET trên Cloudflare Worker (Settings -> Variables and Secrets).',
    )
  }

  const timestamp = Math.floor(Date.now() / 1000)
  const folder = sanitizeFolder(body?.folder)

  const paramsToSign = { timestamp }
  if (folder) {
    paramsToSign.folder = folder
  }

  const stringToSign = Object.keys(paramsToSign)
    .sort()
    .map((key) => `${key}=${paramsToSign[key]}`)
    .join('&')

  const signature = await sha1Hex(`${stringToSign}${apiSecret}`)

  return {
    success: true,
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
  }
}

export async function handleCloudinarySignRequest(request, env = {}) {
  if (request.method !== 'POST') {
    return jsonResponse(
      { success: false, message: 'Method not allowed' },
      405,
      { Allow: 'POST' },
    )
  }

  let body = {}
  try {
    const parsed = await request.json()
    if (parsed && typeof parsed === 'object') {
      body = parsed
    }
  } catch {
    body = {}
  }

  try {
    const payload = await createCloudinarySignaturePayload(body, env || {})
    return jsonResponse(payload, 200)
  } catch (err) {
    return jsonResponse(
      {
        success: false,
        message: err?.message || 'Không thể ký yêu cầu upload Cloudinary',
      },
      500,
    )
  }
}
