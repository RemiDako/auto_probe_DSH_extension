import assert from 'node:assert/strict'
import http from 'node:http'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { autoprobeLaunchSettings, startAutoprobeService, waitForAutoprobeLink } from '../index.js'

function childWith(text, { chunked = false } = {}) {
  let offset = 0
  return {
    collected: {
      stdout: {
        readFrom(fromByte) {
          const all = chunked ? text.slice(Math.min(fromByte, text.length)) : text
          const nextOffset = chunked ? text.length : all.length + fromByte
          return { text: all, nextOffset, lossy: false }
        },
      },
      stderr: { readFrom() { return { text: '', nextOffset: 0, lossy: false } } },
    },
  }
}

test('derives autoprobe root, python, project, device and timeout', () => {
  const settings = autoprobeLaunchSettings({
    autoprobeRoot: 'auto_probe',
    autoprobeDevice: 'mock',
    autoprobeProject: 'auto_probe/tests/fixtures/demo',
    autoprobeStartupTimeoutMs: 1234,
  })
  assert.match(settings.root, /auto_probe$/)
  assert.match(settings.python, /[\\/]\.venv[\\/](Scripts[\\/]python\.exe|bin[\\/]python)$/)
  assert.equal(settings.project, resolve(settings.root, 'tests/fixtures/demo'))
  assert.equal(settings.device, 'mock')
  assert.equal(settings.timeoutMs, 5000)
})

test('finds the launch link in collected stdout', async () => {
  const link = 'http://127.0.0.1:8775/?k=ABCdef_123-456'
  const child = childWith(`启动中...\n${link}\n`)
  assert.equal(await waitForAutoprobeLink(child, 1000, () => false), link)
})

test('finds localhost and IPv6 launch links', async () => {
  assert.equal(
    await waitForAutoprobeLink(childWith('http://localhost:8775/?k=LOCALHOST123\n'), 1000, () => false),
    'http://localhost:8775/?k=LOCALHOST123',
  )
  assert.equal(
    await waitForAutoprobeLink(childWith('http://[::1]:8775/?k=IPV6KEY12345\n'), 1000, () => false),
    'http://[::1]:8775/?k=IPV6KEY12345',
  )
})

test('returns nothing when no link appears or the service is stopped', async () => {
  assert.equal(await waitForAutoprobeLink(childWith('starting'), 200, () => false), undefined)
  assert.equal(await waitForAutoprobeLink(childWith('http://127.0.0.1:8775/?k=NEVERUSED123'), 1000, () => true), undefined)
})

test('starts autoprobe, captures the link, pairs, and stops', async () => {
  const key = 'GOODKEY12345678'
  const token = 'TOKEN1234567890'
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://placeholder')
    if (url.pathname === '/api/project') return res.writeHead(404).end()
    if (url.pathname === '/') {
      if (url.searchParams.has('k')) {
        if (url.searchParams.get('k') !== key) return res.writeHead(401).end()
        res.writeHead(303, {
          location: '/',
          'set-cookie': 'autoprobe_operator=cookie123456; Path=/',
          'x-autoprobe': '9.9.9',
        })
        return res.end()
      }
      if (!String(req.headers.cookie || '').includes('autoprobe_operator=cookie123456')) {
        return res.writeHead(401).end()
      }
      res.writeHead(200, { 'content-type': 'text/html', 'x-autoprobe': '9.9.9' })
      return res.end(`<script>window.UI_TOKEN = "${token}";</script>`)
    }
    res.writeHead(404).end()
  })
  await new Promise(resolvePromise => server.listen(0, '127.0.0.1', resolvePromise))
  const port = server.address().port
  const baseUrl = `http://127.0.0.1:${port}`
  let spawnSpec = null
  let terminated = 0
  let finish
  const done = new Promise(resolvePromise => { finish = resolvePromise })
  const child = {
    collected: {
      stdout: {
        readFrom(offset) {
          const all = `starting...\nhttp://127.0.0.1:${port}/?k=${key}\n`
          return { text: all.slice(offset), nextOffset: all.length, lossy: false }
        },
      },
      stderr: { readFrom() { return { text: '', nextOffset: 0, lossy: false } } },
    },
    done,
    terminate() { terminated += 1; finish({ exitCode: 0, signal: null }) },
    waitForExit() { return done },
  }
  const paired = []
  const handle = await startAutoprobeService({
    ctx: { subprocess: { spawn(spec) { spawnSpec = spec; return child } } },
    baseUrl,
    settings: { root: process.cwd(), python: process.execPath, project: '', device: 'mock', timeoutMs: 1000 },
    signal: new AbortController().signal,
    onPaired: value => paired.push(value),
    log: { info() {}, warn() {} },
  })
  assert.ok(handle)
  assert.equal(spawnSpec.argv[spawnSpec.argv.indexOf('--port') + 1], String(port))
  assert.equal(spawnSpec.argv[spawnSpec.argv.indexOf('--device') + 1], 'mock')
  for (let i = 0; i < 30 && !paired.length; i++) await new Promise(resolvePromise => setTimeout(resolvePromise, 50))
  assert.equal(paired.length, 1)
  assert.equal(paired[0].token, token)
  await handle.stop()
  assert.equal(terminated, 1)
  await new Promise(resolvePromise => server.close(resolvePromise))
})
