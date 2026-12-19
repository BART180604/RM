import { createHash } from 'node:crypto'
import { env } from '../../config/env'
import { fail } from '../../shared/errors/app-error'
import type { ObjectStorage } from './index'

function publicId(key: string): string {
  const dot = key.lastIndexOf('.')
  return dot === -1 ? key : key.slice(0, dot)
}

/**
 * Envoi signé à Cloudinary par son API HTTP : aucune dépendance ajoutée.
 * Le secret ne quitte jamais le serveur et le client ne signe rien.
 */
export function createCloudinaryObjectStorage(): ObjectStorage {
  const cloudName = env.CLOUDINARY_CLOUD_NAME!
  const apiKey = env.CLOUDINARY_API_KEY!
  const apiSecret = env.CLOUDINARY_API_SECRET!
  const folder = env.CLOUDINARY_FOLDER

  return {
    async put(key, body, contentType) {
      const timestamp = Math.floor(Date.now() / 1000)
      const id = publicId(key)
      const signature = createHash('sha1')
        .update(`folder=${folder}&public_id=${id}&timestamp=${timestamp}${apiSecret}`)
        .digest('hex')

      const form = new FormData()
      form.append('file', new Blob([new Uint8Array(body)], { type: contentType }), key.split('/').pop() ?? 'media')
      form.append('api_key', apiKey)
      form.append('timestamp', String(timestamp))
      form.append('folder', folder)
      form.append('public_id', id)
      form.append('signature', signature)

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
        method: 'POST',
        body: form
      })
      if (!response.ok) {
        throw fail.internal('Le stockage des médias a refusé le fichier')
      }
      const data = (await response.json()) as { secure_url?: unknown }
      if (typeof data.secure_url !== 'string') {
        throw fail.internal('Réponse de stockage média invalide')
      }
      return data.secure_url
    },

    getUrl(key) {
      return `https://res.cloudinary.com/${cloudName}/image/upload/${folder}/${publicId(key)}`
    }
  }
}
