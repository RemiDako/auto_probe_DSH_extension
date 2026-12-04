import assert from 'node:assert/strict'
import http from 'node:http'
import { after, before, test } from 'node:test'
import {
  autoprobeApiPrefix, createAutoprobeProxy, extractUiToken, matchAutoprobeApi, normalizeAutoprobeBaseUrl,
  pairWithAutoprobe, parseLaunchLink,
} from '../autoprobe.js'

const key = 'GOODKEY12345678'
const token = 'TOKEN1234567890'
const cookie = 'operatorcookie123456'
const version = '9.9.9'

const upstreamRequests = []
let rejectOperator = false

const upstream = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://placeholder')
  upstreamRequests.push({ method: req.method, path: url.pathname, token: req.headers['x-autoprobe-token'] || null })
  if (url.pathname === '/') {
    if (req.method !== 'GET') return res.writeHead(405).end()
    if (url.searchParams.has('k')) {
      if (url.searchParams.get('k') !== key) {
        return res.writeHead(401, { 'content-type': 'text/html', 'x-autoprobe': version }).end('locked')
      }
      res.writeHead(303, {
        location: '/',
        'set-cookie': `autoprobe_operator=${cookie}; HttpOnly; SameSite=strict; Path=/`,
        'x-autoprobe': version,
      })
      return res.end()
    }
    if (!String(req.headers.cookie || '').includes(`autoprobe_operator=${cookie}`)) {
      return res.writeHead(401, { 'content-type': 'text/html', 'x-autoprobe': version }).end('locked')
    }
    res.writeHead(200, { 'content-type': 'text/html', 'x-autoprobe': version })
    return res.end(`<!doctype html><script>window.UI_TOKEN = "${token}";</script>`)
  }
  if (!url.pathname.startsWith('/api/')) return res.writeHead(404).end()
  const api = url.pathname.slice('/api/'.length)
  if (api === 'project') {
    res.writeHead(200, { 'content-type': 'application/json', 'x-autoprobe': version })
    return res.end(JSON.stringify({ loaded: true, revision: 1, name: 'demo' }))
  }
  if (api === 'board.svg') {
    res.writeHead(200, { 'content-type': 'image/svg+xml', 'x-autoprobe': version })
    return res.end('<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  }
  if (api === 'events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'x-autoprobe': version })
    res.write('retry: 1500\n\n')
    return
  }
  if (api === 'whoami') {
    res.writeHead(200, { 'content-type': 'application/json', 'x-autoprobe': version })
    return res.end(JSON.stringify({ operator: req.headers['x-autoprobe-token'] === token }))
  }
  if (api === 'settings') {
    if (req.method === 'PUT') {
      if (rejectOperator || req.headers['x-autoprobe-token'] !== token) {
        res.writeHead(403, { 'content-type': 'application/json', 'x-autoprobe': version })
        return res.end(JSON.stringify({ ok: false, error: { code: 'operator_only', message: 'operator only' } }))
      }
      res.writeHead(200, { 'content-type': 'application/json', 'x-autoprobe': version })
      return res.end(JSON.stringify({ side_up: 'bottom', require_approval: true }))
    }
    res.writeHead(200, { 'content-type': 'application/json', 'x-autoprobe': version })
    return res.end(JSON.stringify({ side_up: 'top', require_approval: true }))
  }
  if (api === 'jobs/abc123/approve') {
    if (req.headers['x-autoprobe-token'] !== token) {
      res.writeHead(403, { 'content-type': 'application/json', 'x-autoprobe': version })
      return res.end(JSON.stringify({ ok: false, error: { code: 'operator_only', message: 'operator only' } }))
    }
    res.writeHead(200, { 'content-type': 'application/json', 'x-autoprobe': version })
    return res.end(JSON.stringify({ id: 'abc123', state: 'submitted' }))
  }
  res.writeHead(404, { 'content-type': 'application/json', 'x-autoprobe': version })
  res.end(JSON.stringify({ ok: false, error: { code: 'not_found', message: 'no' } }))
})

let baseUrl = ''
let proxyServer = ''
let proxyOrigin = ''
let session = null
let cleared = 0

before(async () => {
  await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${upstream.address().port}`
  const proxy = createAutoprobeProxy({
    getBaseUrl: () => baseUrl,
    getSession: () => session,
    clearSession: () => { cleared += 1; session = null },
    logger: { warn() {} },
  })
  proxyServer = http.createServer((req, res) => {
    if (!req.url.startsWith('/api/')) return res.writeHead(404).end()
    req.url = `/dsh-pi/autoprobe/api/${req.url.slice('/api/'.length)}`
    proxy.handle(req, res)
  })
  await new Promise(resolve => proxyServer.listen(0, '127.0.0.1', resolve))
  proxyOrigin = `http://127.0.0.1:${proxyServer.address().port}`
})

after(async () => {
  await new Promise(resolve => proxyServer.close(resolve))
  await new Promise(resolve => upstream.close(resolve))
})

test('shares the Pi route namespace', () => {
  assert.equal(autoprobeApiPrefix, '/dsh-pi/autoprobe/api/')
})

test('normalizes only loopback autoprobe addresses', () => {
  assert.equal(normalizeAutoprobeBaseUrl('http://127.0.0.1:8775'), 'http://127.0.0.1:8775')
  assert.equal(normalizeAutoprobeBaseUrl(' http://localhost:8765/ '), 'http://localhost:8765')
  assert.equal(normalizeAutoprobeBaseUrl('http://[::1]:8775'), 'http://[::1]:8775')
  for (const bad of [
    'https://127.0.0.1:8775', 'http://10.0.0.2:8775', 'http://0.0.0.0:8775',
    'http://127.0.0.1:8775/api', 'http://127.0.0.1:8775?x=1', 'http://user:pw@127.0.0.1:8775',
    'http://127.0.0.1', 'http://127.0.0.1:0', 'not a url', '', null,
  ]) assert.equal(normalizeAutoprobeBaseUrl(bad), undefined)
})

test('parses a launch key, a full link, and rejects other origins', () => {
  assert.deepEqual(parseLaunchLink(key, baseUrl), { key })
  assert.deepEqual(parseLaunchLink(`${baseUrl}/?k=${key}`, baseUrl), { key })
  const localhost = baseUrl.replace('127.0.0.1', 'localhost')
  assert.deepEqual(parseLaunchLink(`${localhost}/?k=${key}`, baseUrl), { key })
  assert.equal(parseLaunchLink(`http://127.0.0.1:1/?k=${key}`, baseUrl), undefined)
  assert.equal(parseLaunchLink(`${baseUrl}/?k=${key}&x=1`, baseUrl), undefined)
  assert.equal(parseLaunchLink(`${baseUrl}/?k=short`, baseUrl), undefined)
  assert.equal(parseLaunchLink(`${baseUrl}/other?k=${key}`, baseUrl), undefined)
})

test('extracts the UI token from the operator page', () => {
  assert.equal(extractUiToken(`<script>window.UI_TOKEN = "${token}";</script>`), token)
  assert.equal(extractUiToken('<script>window.UI_TOKEN = "bad token";</script>'), undefined)
})

test('allowlists the autoprobe API surface', () => {
  assert.equal(matchAutoprobeApi('GET', 'project').allow[0], 'GET')
  assert.deepEqual(matchAutoprobeApi('POST', 'jobs/job-1/approve'), { type: 'json', allow: ['POST'], operator: true })
  assert.equal(matchAutoprobeApi('POST', 'jobs/job-1/cancel').operator, false)
  assert.deepEqual(matchAutoprobeApi('PUT', 'device').operatorMethods, ['PUT'])
  assert.equal(matchAutoprobeApi('GET', 'sheets/3.svg').type, 'svg')
  assert.equal(matchAutoprobeApi('GET', 'events').type, 'events')
  for (const bad of ['../project', 'project/../../x', 'jobs/%2e', 'nope', 'sheets/x.svg', '']) {
    assert.equal(matchAutoprobeApi('GET', bad), undefined)
  }
})

test('pairs with the launch link without leaking the token to the page caller', async () => {
  const paired = await pairWithAutoprobe(baseUrl, `${baseUrl}/?k=${key}`)
  assert.equal(paired.token, token)
  assert.equal(paired.version, version)
  await assert.rejects(
    pairWithAutoprobe(baseUrl, `${baseUrl}/?k=WRONGKEY123456`),
    error => error.code === 'PAIR_REJECTED' && error.status === 401,
  )
  await assert.rejects(
    pairWithAutoprobe('http://127.0.0.1:1', `http://127.0.0.1:1/?k=${key}`),
    error => error.code === 'AUTOPROBE_UNREACHABLE',
  )
})

test('proxies reads, operator writes, and the event stream', async () => {
  session = { token }
  const project = await fetch(`${proxyOrigin}/api/project`)
  assert.equal(project.status, 200)
  assert.equal((await project.json()).name, 'demo')
  const board = await fetch(`${proxyOrigin}/api/board.svg`)
  assert.equal(board.headers.get('content-type'), 'image/svg+xml')
  assert.match(await board.text(), /<svg/)
  const settings = await fetch(`${proxyOrigin}/api/settings`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ side_up: 'bottom' }),
  })
  assert.equal(settings.status, 200)
  assert.equal((await settings.json()).side_up, 'bottom')
  assert.ok(upstreamRequests.some(request => request.path === '/api/settings' && request.token === token))

  const approve = await fetch(`${proxyOrigin}/api/jobs/abc123/approve`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
  })
  assert.equal(approve.status, 200)

  const controller = new AbortController()
  const events = await fetch(`${proxyOrigin}/api/events`, { signal: controller.signal })
  assert.equal(events.status, 200)
  assert.match(events.headers.get('content-type'), /text\/event-stream/)
  const reader = events.body.getReader()
  const first = await reader.read()
  assert.match(new TextDecoder().decode(first.value), /retry: 1500/)
  controller.abort()
  await reader.cancel().catch(() => {})
})

test('drops a stale token when whoami reports operator false', async () => {
  session = { token: 'WRONGTOKEN' }
  cleared = 0
  const response = await fetch(`${proxyOrigin}/api/whoami`)
  assert.equal(response.status, 200)
  assert.equal((await response.json()).operator, false)
  assert.equal(cleared, 1)
  assert.equal(session, null)
})

test('rejects unpaired operator writes and unknown routes', async () => {
  session = null
  const unpaired = await fetch(`${proxyOrigin}/api/settings`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ side_up: 'top' }),
  })
  assert.equal(unpaired.status, 403)
  assert.equal((await unpaired.json()).error.code, 'PAIR_REQUIRED')
  const unknown = await fetch(`${proxyOrigin}/api/not-a-route`)
  assert.equal(unknown.status, 404)
  const missing = await fetch(`${proxyOrigin}/api/jobs`)
  assert.equal(missing.status, 404)
})

test('rejects oversized proxied bodies', async () => {
  session = { token }
  const big = await fetch(`${proxyOrigin}/api/settings`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ padding: 'x'.repeat(70 * 1024) }),
  })
  assert.equal(big.status, 413)
})

test('drops a stale operator token after autoprobe rejects it', async () => {
  session = { token }
  rejectOperator = true
  cleared = 0
  const stale = await fetch(`${proxyOrigin}/api/settings`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ side_up: 'top' }),
  })
  assert.equal(stale.status, 403)
  assert.equal((await stale.json()).error.code, 'operator_only')
  assert.equal(cleared, 1)
  assert.equal(session, null)
  rejectOperator = false
})
