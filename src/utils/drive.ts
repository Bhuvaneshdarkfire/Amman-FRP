export function parseDriveUrl(raw: string) {
  try {
    const u = new URL(raw)
    if (
      u.protocol !== 'https:' ||
      !['drive.google.com', 'www.drive.google.com', 'docs.google.com'].includes(
        u.hostname,
      )
    )
      return null
    const id =
      u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] ?? u.searchParams.get('id')
    if (!id || !/^[A-Za-z0-9_-]{10,200}$/.test(id)) return null
    return { id, resourceKey: u.searchParams.get('resourcekey') ?? undefined }
  } catch {
    return null
  }
}
export function hasValidImageSignature(bytes: Uint8Array, mime: string) {
  if (bytes.length < 8) return false
  if (mime === 'image/jpeg') return bytes[0] === 255 && bytes[1] === 216
  if (mime === 'image/png')
    return bytes
      .slice(0, 8)
      .every((v, i) => v === [137, 80, 78, 71, 13, 10, 26, 10][i])
  if (mime === 'image/webp')
    return (
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
    )
  if (mime === 'image/gif')
    return String.fromCharCode(...bytes.slice(0, 3)) === 'GIF'
  if (mime === 'image/avif')
    return String.fromCharCode(...bytes.slice(4, 12)).includes('ftypavif')
  return false
}
