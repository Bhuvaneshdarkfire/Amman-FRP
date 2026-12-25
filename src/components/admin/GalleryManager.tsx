import { useCallback, useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, where } from 'firebase/firestore'
import { Check, Plus, Trash2 } from 'lucide-react'
import { db } from '../../services/firebase'

type Media = { id: string; title?: string; caption?: string; category?: string; publicImageUrl?: string }
type GalleryItem = { id: string; mediaId: string; caption?: string; displayOrder?: number }

/** Choose which published media images appear on the public Gallery page. */
export default function GalleryManager({ onMessage }: { onMessage: (text: string) => void }) {
  const [media, setMedia] = useState<Media[]>([])
  const [gallery, setGallery] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    if (!db) return
    setLoading(true)
    try {
      const [m, g] = await Promise.all([
        getDocs(query(collection(db, 'media'), where('published', '==', true), limit(200))),
        getDocs(query(collection(db, 'gallery'), limit(200))),
      ])
      setMedia(m.docs.map(d => ({ id: d.id, ...d.data() }) as Media))
      setGallery(g.docs.map(d => ({ id: d.id, ...d.data() }) as GalleryItem))
    } catch {
      onMessage('Could not load gallery images. Check your connection and administrator permissions.')
    } finally {
      setLoading(false)
    }
  }, [onMessage])

  useEffect(() => { void load() }, [load])

  async function add(item: Media) {
    if (!db) return
    setBusyId(item.id)
    try {
      const record = { mediaId: item.id, caption: item.caption || item.title || 'FRP image', published: true, displayOrder: Date.now(), createdAt: serverTimestamp() }
      const created = await addDoc(collection(db, 'gallery'), record)
      setGallery(list => [...list, { id: created.id, ...record }])
      onMessage(`“${item.title || 'Image'}” is now shown in the website gallery.`)
    } catch {
      onMessage('Could not add the image to the gallery.')
    } finally {
      setBusyId('')
    }
  }

  async function remove(item: Media, entry: GalleryItem) {
    if (!db || !confirm('Remove this image from the website gallery? The image stays in the Media Library.')) return
    setBusyId(item.id)
    try {
      await deleteDoc(doc(db, 'gallery', entry.id))
      setGallery(list => list.filter(x => x.id !== entry.id))
      onMessage(`“${item.title || 'Image'}” was removed from the website gallery.`)
    } catch {
      onMessage('Could not remove the image from the gallery.')
    } finally {
      setBusyId('')
    }
  }

  if (loading) return <div className="admin-empty">Loading images…</div>
  if (!media.length) return <div className="admin-empty">No published images yet. Upload an image in the Media Library and tick “Publish” first.</div>

  return <div className="gallery-manager">
    <p className="gallery-manager-hint">{gallery.length} of {media.length} published images are shown on the public Gallery page. Click an image’s button to add or remove it.</p>
    <div className="gallery-manager-grid">
      {media.map(item => {
        const entry = gallery.find(g => g.mediaId === item.id)
        return <figure key={item.id} className={entry ? 'in-gallery' : ''}>
          <img src={item.publicImageUrl} alt={item.title ?? ''} loading="lazy" />
          <figcaption>
            <b>{item.title || 'Untitled image'}</b>
            <small>{item.category || 'Other'}</small>
          </figcaption>
          {entry
            ? <button type="button" disabled={busyId === item.id} onClick={() => void remove(item, entry)}><Check size={15} /> In gallery <Trash2 size={14} /></button>
            : <button type="button" disabled={busyId === item.id} onClick={() => void add(item)}><Plus size={15} /> Add to gallery</button>}
        </figure>
      })}
    </div>
  </div>
}
