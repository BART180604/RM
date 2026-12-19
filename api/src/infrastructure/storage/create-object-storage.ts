import { env } from '../../config/env'
import { fail } from '../../shared/errors/app-error'
import type { ObjectStorage } from './index'
import { createCloudinaryObjectStorage } from './cloudinary-object-storage'

function createDisabledObjectStorage(): ObjectStorage {
  return {
    async put() {
      throw fail.validation("Le stockage des médias n'est pas configuré sur ce serveur")
    },
    getUrl(key) {
      return key
    }
  }
}

export function createObjectStorage(): ObjectStorage {
  return env.MEDIA_DRIVER === 'cloudinary'
    ? createCloudinaryObjectStorage()
    : createDisabledObjectStorage()
}
