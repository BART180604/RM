import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { buildApp } from '../src/app'

test('inscription, connexion, rafraîchissement et déconnexion', async () => {
  const app = await buildApp()
  const email = `chef-${randomUUID()}@example.test`
  const password = 'mot-de-passe-solide-2026'

  const registered = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email, password, restaurantName: 'Chez Awa' }
  })
  assert.equal(registered.statusCode, 201)
  const first = registered.json()
  assert.equal(typeof first.accessToken, 'string')
  assert.equal(typeof first.refreshToken, 'string')
  assert.equal(first.expiresIn > 0, true)

  const duplicate = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email, password, restaurantName: 'Chez Awa' }
  })
  assert.equal(duplicate.statusCode, 409)

  const weak = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email: `faible-${randomUUID()}@example.test`, password: 'court', restaurantName: 'Chez Awa' }
  })
  assert.equal(weak.statusCode, 400)

  const login = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password }
  })
  assert.equal(login.statusCode, 200)
  const second = login.json()

  const me = await app.inject({
    method: 'GET',
    url: '/auth/me',
    headers: { authorization: `Bearer ${second.accessToken}` }
  })
  assert.equal(me.statusCode, 200)
  const meBody = me.json()
  assert.equal(meBody.userId.length > 0, true)
  assert.equal(meBody.membership.tenantId.length > 0, true)

  const anonymousMe = await app.inject({ method: 'GET', url: '/auth/me' })
  assert.equal(anonymousMe.statusCode, 401)

  const wrongPassword = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'mauvais-mot-de-passe-2026' }
  })
  assert.equal(wrongPassword.statusCode, 401)

  const refreshed = await app.inject({
    method: 'POST',
    url: '/auth/refresh',
    payload: { refreshToken: second.refreshToken }
  })
  assert.equal(refreshed.statusCode, 200)
  const third = refreshed.json()

  const replay = await app.inject({
    method: 'POST',
    url: '/auth/refresh',
    payload: { refreshToken: second.refreshToken }
  })
  assert.equal(replay.statusCode, 401)

  const logout = await app.inject({
    method: 'POST',
    url: '/auth/logout',
    payload: { refreshToken: third.refreshToken }
  })
  assert.equal(logout.statusCode, 204)

  const afterLogout = await app.inject({
    method: 'POST',
    url: '/auth/refresh',
    payload: { refreshToken: third.refreshToken }
  })
  assert.equal(afterLogout.statusCode, 401)

  await app.close()
})
