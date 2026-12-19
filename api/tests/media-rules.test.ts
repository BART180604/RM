import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildMediaDraft,
  formatMaxMediaSize,
  mediaExtension
} from '../src/modules/media/media.service'

const TENANT_ID = '11111111-1111-4111-8111-111111111111'
const USER_ID = '33333333-3333-4333-8333-333333333333'
const MEDIA_ID = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2026-12-19T10:00:00.000Z')
const MAX = 5 * 1024 * 1024

const CONTEXT = { tenantId: TENANT_ID, userId: USER_ID }
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

test('une image acceptée prépare une clé préfixée par le tenant', () => {
  const draft = buildMediaDraft(
    { content: PNG, mimeType: 'image/png', purpose: 'logo' },
    CONTEXT,
    MEDIA_ID,
    MAX,
    NOW
  )
  assert.equal(draft.storageKey, `tenants/${TENANT_ID}/site/${MEDIA_ID}.png`)
  assert.equal(draft.mimeType, 'image/png')
  assert.equal(draft.sizeBytes, PNG.length)
  assert.equal(draft.checksum.length, 64)
  assert.equal(draft.purpose, 'logo')
  assert.equal(draft.createdByUserId, USER_ID)
  assert.equal(draft.createdAt.getTime(), NOW.getTime())
})

test('le type MIME est normalisé et les formats inconnus sont refusés', () => {
  assert.equal(mediaExtension('IMAGE/WEBP; charset=binary'), 'webp')
  assert.equal(mediaExtension('image/svg+xml'), null)
  assert.throws(
    () => buildMediaDraft({ content: PNG, mimeType: 'image/svg+xml', purpose: null }, CONTEXT, MEDIA_ID, MAX, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un fichier vide ou trop volumineux est refusé avant envoi', () => {
  assert.throws(
    () => buildMediaDraft({ content: Buffer.alloc(0), mimeType: 'image/png', purpose: null }, CONTEXT, MEDIA_ID, MAX, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  assert.throws(
    () => buildMediaDraft({ content: Buffer.alloc(MAX + 1), mimeType: 'image/png', purpose: null }, CONTEXT, MEDIA_ID, MAX, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
  const exact = buildMediaDraft(
    { content: Buffer.alloc(MAX), mimeType: 'image/jpeg', purpose: null },
    CONTEXT,
    MEDIA_ID,
    MAX,
    NOW
  )
  assert.equal(exact.sizeBytes, MAX)
})

test('la taille maximale est affichée lisiblement', () => {
  assert.equal(formatMaxMediaSize(5 * 1024 * 1024), '5 Mo')
  assert.equal(formatMaxMediaSize(1.5 * 1024 * 1024), '1.5 Mo')
  assert.equal(formatMaxMediaSize(512 * 1024), '512 Ko')
})
