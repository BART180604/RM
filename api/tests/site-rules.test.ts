import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assertPublishable,
  buildSiteDraft,
  MAX_SITE_DOCUMENT_BYTES
} from '../src/modules/site/site.service'

const CONTEXT = {
  tenantId: '11111111-1111-4111-8111-111111111111',
  establishmentId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333'
}
const NOW = new Date('2026-12-19T10:00:00.000Z')

const INPUT = {
  document: { identity: { name: 'Le Palmier' }, sections: [{ id: 'hero', visible: true }] },
  templateId: ' luxury-dining ',
  themeId: 'pure-white-gold',
  note: '  Première version  '
}

test('un brouillon de site normalise ses repères et garde le document', () => {
  const draft = buildSiteDraft(INPUT, CONTEXT, NOW)
  assert.equal(draft.tenantId, CONTEXT.tenantId)
  assert.equal(draft.establishmentId, CONTEXT.establishmentId)
  assert.equal(draft.templateId, 'luxury-dining')
  assert.equal(draft.themeId, 'pure-white-gold')
  assert.equal(draft.note, 'Première version')
  assert.deepEqual(draft.document, INPUT.document)
  assert.equal(draft.createdByUserId, CONTEXT.userId)
  assert.equal(draft.createdAt.getTime(), NOW.getTime())
})

test('un document non objet ou trop volumineux est refusé', () => {
  for (const document of [null, [], 'texte', 42]) {
    assert.throws(
      () => buildSiteDraft({ ...INPUT, document: document as never }, CONTEXT, NOW),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
  assert.throws(
    () => buildSiteDraft({ ...INPUT, document: { contenu: 'x'.repeat(MAX_SITE_DOCUMENT_BYTES + 1) } }, CONTEXT, NOW),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
  )
})

test('un modèle ou un thème vide est refusé', () => {
  for (const input of [
    { ...INPUT, templateId: '   ' },
    { ...INPUT, themeId: '' },
    { ...INPUT, templateId: 'x'.repeat(65) }
  ]) {
    assert.throws(
      () => buildSiteDraft(input, CONTEXT, NOW),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
})

test('un modèle inconnu ou un thème incompatible est refusé', () => {
  for (const input of [
    { ...INPUT, templateId: 'modele-inconnu' },
    { ...INPUT, themeId: 'theme-inconnu' }
  ]) {
    assert.throws(
      () => buildSiteDraft(input, CONTEXT, NOW),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR'
    )
  }
})

test('publier exige un brouillon', () => {
  assert.throws(
    () => assertPublishable({ draft: null, published: null }),
    (error: unknown) => (error as { code?: string }).code === 'STATE_TRANSITION_FORBIDDEN'
  )
  assert.doesNotThrow(() =>
    assertPublishable({
      draft: {
        id: '44444444-4444-4444-8444-444444444444',
        status: 'DRAFT',
        templateId: 'luxury-dining',
        themeId: 'pure-white-gold',
        note: '',
        document: {},
        createdByUserId: null,
        createdAt: NOW
      },
      published: null
    })
  )
})
