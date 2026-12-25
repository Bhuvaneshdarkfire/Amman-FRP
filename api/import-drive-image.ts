import { createHash } from 'node:crypto'
import { randomUUID } from 'node:crypto'
import { imageSize } from 'image-size'
import {
  getAdminBucket,
  adminDb,
  json,
  requireAdmin,
} from '../server/firebaseAdmin'
import { hasValidImageSignature, parseDriveUrl } from '../src/utils/drive'

const MAX_BYTES = 12 * 1024 * 1024
const recent = new Map<string, number[]>()
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST')
    return json(res, 405, { error: 'Method not allowed.' })
  const origin = req.headers.origin
  if (!process.env.SITE_URL)
    return json(res, 503, { error: 'Server origin is not configured.' })
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(process.env.SITE_URL).origin)
        return json(res, 403, { error: 'Request origin not allowed.' })
    } catch {
      return json(res, 403, { error: 'Invalid request origin.' })
    }
  }
  const user = await requireAdmin(req)
  if (!user)
    return json(res, 401, {
      error: 'Authorized Firebase administrator access is required.',
    })
  const ip = String(req.headers['x-forwarded-for'] ?? 'unknown').split(',')[0]
  const now = Date.now(),
    hits = (recent.get(ip) ?? []).filter((x) => now - x < 60_000)
  if (hits.length >= 5)
    return json(res, 429, {
      error: 'Too many import attempts. Try again shortly.',
    })
  hits.push(now)
  recent.set(ip, hits)
  const parsed = parseDriveUrl(String(req.body?.url ?? '')),
    title = String(req.body?.title ?? '')
      .trim()
      .slice(0, 160)
  if (!parsed)
    return json(res, 400, {
      error: 'Paste a supported Google Drive file sharing link.',
    })
  if (!title) return json(res, 400, { error: 'Enter an image title.' })
  const key = process.env.GOOGLE_DRIVE_API_KEY
  if (!key)
    return json(res, 503, {
      error: 'Google Drive import is not configured on the server.',
    })
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 15_000)
  const headers: Record<string, string> = {}
  if (parsed.resourceKey)
    headers['X-Goog-Drive-Resource-Keys'] = `${parsed.id}/${parsed.resourceKey}`
  try {
    const adminBucket = getAdminBucket()
    const existing = await adminDb.collection('media').where('googleDriveFileId', '==', parsed.id).limit(1).get()
    if (!existing.empty) return json(res, 409, { error: 'This Drive file has already been imported.' })
    const metaUrl = new URL(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(parsed.id)}`,
    )
    metaUrl.searchParams.set('fields', 'id,name,mimeType,size')
    metaUrl.searchParams.set('key', key)
    const metaRes = await fetch(metaUrl, {
      headers,
      signal: controller.signal,
      redirect: 'error',
    })
    if (!metaRes.ok)
      return json(res, metaRes.status === 404 ? 404 : 403, {
        error:
          metaRes.status === 404
            ? 'Drive file not found.'
            : 'Could not access the file. Check link-sharing permissions.',
      })
    const meta = (await metaRes.json()) as { mimeType?: string; size?: string }
    if (
      !meta.mimeType?.startsWith('image/') ||
      meta.mimeType === 'image/svg+xml'
    )
      return json(res, 415, {
        error: 'This file is not a supported raster image.',
      })
    if (Number(meta.size ?? 0) > MAX_BYTES)
      return json(res, 413, { error: 'Image exceeds the 12 MB limit.' })
    const download = new URL(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(parsed.id)}`,
    )
    download.searchParams.set('alt', 'media')
    download.searchParams.set('key', key)
    const r = await fetch(download, {
      headers,
      signal: controller.signal,
      redirect: 'error',
    })
    if (!r.ok)
      return json(res, 403, {
        error: 'Drive could not download this image. Confirm sharing access.',
      })
    const bytes = Buffer.from(await r.arrayBuffer()),
      mime = r.headers.get('content-type')?.split(';')[0] ?? ''
    if (!bytes.length || bytes.length > MAX_BYTES)
      return json(res, 413, {
        error: 'Downloaded image is empty or too large.',
      })
    if (!hasValidImageSignature(bytes, mime))
      return json(res, 415, {
        error: 'File content did not match a supported image type.',
      })
    let dimensions: { width?: number; height?: number }
    try {
      dimensions = imageSize(bytes)
    } catch {
      return json(res, 415, {
        error: 'Image dimensions could not be read for this format.',
      })
    }
    if (
      !dimensions.width ||
      !dimensions.height ||
      dimensions.width > 12000 ||
      dimensions.height > 12000 ||
      dimensions.width * dimensions.height > 50_000_000
    )
      return json(res, 413, {
        error:
          'Image dimensions are invalid or exceed 12,000 pixels per side / 50 megapixels.',
      })
    const hash = createHash('sha256').update(bytes).digest('hex')
    const dupe = await adminDb
      .collection('media')
      .where('sha256', '==', hash)
      .limit(1)
      .get()
    if (!dupe.empty)
      return json(res, 409, {
        error: 'An identical image is already in the library.',
      })
    const ext = (
      {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif',
        'image/avif': 'avif',
      } as Record<string, string>
    )[mime]
    if (!ext) return json(res, 415, { error: 'Unsupported image format.' })
    const path = `public/media/${hash}.${ext}`,
      token = randomUUID(),
      file = adminBucket.file(path)
    await file.save(bytes, {
      metadata: {
        contentType: mime,
        cacheControl: 'public,max-age=31536000,immutable',
        metadata: { firebaseStorageDownloadTokens: token },
      },
      resumable: false,
    })
    const publicImageUrl = `https://firebasestorage.googleapis.com/v0/b/${adminBucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`
    const record = {
      title,
      altText: title,
      caption: '',
      sourceType: 'google_drive',
      googleDriveUrl: String(req.body.url),
      googleDriveFileId: parsed.id,
      storagePath: path,
      publicImageUrl,
      thumbnailUrl: publicImageUrl,
      mimeType: mime,
      fileSize: bytes.length,
      width: dimensions.width,
      height: dimensions.height,
      sha256: hash,
      category: 'Other',
      published: true,
      featured: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const ref = await adminDb.collection('media').add(record)
    return json(res, 201, { media: { id: ref.id, ...record } })
  } catch (e) {
    console.error('drive_import_error', e)
    return json(res, 502, {
      error:
        e instanceof Error && e.name === 'AbortError'
          ? 'Drive timed out. Retry the import.'
          : 'Network error while retrieving the Drive image.',
    })
  } finally {
    clearTimeout(timer)
  }
}
