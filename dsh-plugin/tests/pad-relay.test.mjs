import assert from 'node:assert/strict'
import http from 'node:http'
import { test } from 'node:test'
import { padTarget, resolvePadSelection, sendPadSelection } from '../index.js'

function autoprobeServer(port, handler) {
  const server = http.createServer((req, res) => {
    res.setHeader('x-autoprobe', '9.9.9')
    handler(req, res)
  })
  return new Promise(resolvePromise => server.listen(port, '127.0.0.1', () => resolvePromise(server)))
}

test('resolves a selected pin to pad coordinates', async () => {
  const server = await autoprobeServer(0, (req, res) => {
    const url = new URL(req.url, 'http://placeholder')
    if (url.pathname === '/api/pin' && url.searchParams.get('ref') === 'P1' &&
        url.searchParams.get('pin') === '28' && url.searchParams.get('uid') === 'P1.28') {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ uid: 'P1.28', ref: 'P1', pin: '28', x_mm: 136.4095, y_mm: 117.376 }))
    }
    res.writeHead(404).end()
  })
  const port = server.address().port
  try {
    assert.deepEqual(
      await resolvePadSelection(`http://127.0.0.1:${port}`, { ref: 'P1', pin: '28', uid: 'P1.28', source: 'ui' }),
      { pad_id: 'P1.28', x_mm: 136.4095, y_mm: 117.376 },
    )
  } finally {
    await new Promise(resolvePromise => server.close(resolvePromise))
  }
})

test('resolves a selected net to its best probe point', async () => {
  const server = await autoprobeServer(0, (req, res) => {
    const url = new URL(req.url, 'http://placeholder')
    if (url.pathname === '/api/net' && url.searchParams.get('name') === 'LCD_SDA') {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ probe_points: [{ uid: 'P1.28', x_mm: 136.4, y_mm: 117.3 }] }))
    }
    res.writeHead(404).end()
  })
  const port = server.address().port
  try {
    assert.deepEqual(
      await resolvePadSelection(`http://127.0.0.1:${port}`, { net: 'LCD_SDA', source: 'ai' }),
      { pad_id: 'P1.28', x_mm: 136.4, y_mm: 117.3 },
    )
  } finally {
    await new Promise(resolvePromise => server.close(resolvePromise))
  }
})

test('ignores component and empty selections, and rejects unusable pads', async () => {
  assert.equal(await resolvePadSelection('http://127.0.0.1:1', { ref: 'U1' }), undefined)
  assert.equal(await resolvePadSelection('http://127.0.0.1:1', null), undefined)
  assert.equal(padTarget({ uid: 'U1.1', x_mm: Number.NaN, y_mm: 0 }), undefined)
  assert.equal(padTarget({ uid: 'U1.1', x_mm: 1_000_001, y_mm: 0 }), undefined)
  assert.equal(padTarget({ uid: 'bad\u0000id', x_mm: 1, y_mm: 2 }), undefined)
  assert.deepEqual(padTarget({ uid: 'U1.1', x_mm: 1, y_mm: 2 }), { pad_id: 'U1.1', x_mm: 1, y_mm: 2 })
})

test('posts a pad selection to the PC bridge and verifies its receipt', async () => {
  let seen = null
  const server = http.createServer((req, res) => {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      seen = { method: req.method, path: req.url, body: JSON.parse(body) }
      res.writeHead(200, { 'content-type': 'application/json', 'x-dsh-pi-bridge-instance': 'instance-1' })
      res.end(JSON.stringify({ ...seen.body, received: true }))
    })
  })
  await new Promise(resolvePromise => server.listen(0, '127.0.0.1', resolvePromise))
  const port = server.address().port
  const target = { pad_id: 'P1.28', x_mm: 136.4095, y_mm: 117.376 }
  try {
    const receipt = await sendPadSelection(port, 'instance-1', target)
    assert.deepEqual(receipt, { ...target, received: true })
    assert.deepEqual(seen, { method: 'POST', path: '/api/v1/pcb/pad-selection', body: target })
  } finally {
    await new Promise(resolvePromise => server.close(resolvePromise))
  }
})

test('rejects a wrong bridge instance or an unconfirmed receipt', async () => {
  let calls = 0
  const server = http.createServer((req, res) => {
    calls += 1
    const wrong = calls === 1
    res.writeHead(wrong ? 200 : 502, {
      'content-type': 'application/json',
      'x-dsh-pi-bridge-instance': wrong ? 'other-instance' : 'instance-1',
    })
    res.end(JSON.stringify({ received: true, pad_id: 'P1.28', x_mm: 1, y_mm: 2 }))
  })
  await new Promise(resolvePromise => server.listen(0, '127.0.0.1', resolvePromise))
  const port = server.address().port
  const target = { pad_id: 'P1.28', x_mm: 1, y_mm: 2 }
  try {
    await assert.rejects(sendPadSelection(port, 'instance-1', target), /instance mismatch/)
    await assert.rejects(sendPadSelection(port, 'instance-1', target), /HTTP 502/)
  } finally {
    await new Promise(resolvePromise => server.close(resolvePromise))
  }
})
