import { randomUUID } from 'node:crypto'
import { existsSync, realpathSync } from 'node:fs'
import { isIPv4 } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  autoprobeApiPrefix, createAutoprobeProxy, defaultAutoprobeBaseUrl,
  normalizeAutoprobeBaseUrl, pairWithAutoprobe, readJsonBody,
} from './autoprobe.js'

export const inject = ['webServer', 'connection', 'mcpManager', 'subprocess', 'configEditor']
export const defaultPiBaseUrl = 'http://10.10.103.50:8766'

export function normalizePiBaseUrl(value) {
  if (typeof value !== 'string') return
  const match = /^http:\/\/([0-9.]+):([0-9]{1,5})\/?$/.exec(value.trim())
  if (!match || !isIPv4(match[1])) return
  const [a, b] = match[1].split('.').map(Number)
  const port = Number(match[2])
  if (!port || port > 65535 || !(a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168))) return
  return `http://${match[1]}:${port}`
}
const instanceHeader = 'x-dsh-pi-bridge-instance'
const padSelectionPath = '/api/v1/pcb/pad-selection'

function pythonLaunch() {
  // Local bundle installation links this directory into the DSH profile.
  const root = process.env.BRIDGE_WORKSPACE || dirname(dirname(realpathSync(fileURLToPath(import.meta.url))))
  const python = process.env.BRIDGE_MCP_PYTHON || (process.platform === 'win32'
    ? join(root, '.venv', 'Scripts', 'python.exe')
    : join(root, '.venv', 'bin', 'python'))
  return { root, python }
}

function sleep(ms) {
  return new Promise(resolvePromise => setTimeout(resolvePromise, ms))
}

function autoprobeLaunchSettings(config = {}) {
  const workspace = process.env.BRIDGE_WORKSPACE || dirname(dirname(realpathSync(fileURLToPath(import.meta.url))))
  const root = resolve(workspace, process.env.AUTOPROBE_ROOT || config.autoprobeRoot || 'auto_probe')
  const python = resolve(workspace, process.env.AUTOPROBE_PYTHON || config.autoprobePython || (process.platform === 'win32'
    ? join(root, '.venv', 'Scripts', 'python.exe')
    : join(root, '.venv', 'bin', 'python')))
  const project = process.env.AUTOPROBE_PROJECT || config.autoprobeProject || ''
  const timeout = Number(config.autoprobeStartupTimeoutMs)
  const pcPort = process.env.BRIDGE_PC_PORT || '8765'
  return {
    root,
    python,
    project: project ? resolve(workspace, project) : '',
    device: process.env.AUTOPROBE_DEVICE || config.autoprobeDevice || `http://127.0.0.1:${pcPort}`,
    timeoutMs: Number.isFinite(timeout) ? Math.min(120000, Math.max(5000, timeout)) : 30000,
  }
}

async function probeAutoprobe(baseUrl, signal) {
  const timeout = AbortSignal.timeout(1500)
  try {
    const response = await fetch(`${baseUrl}/api/project`, {
      headers: { accept: 'application/json' },
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    const found = response.ok && Boolean(response.headers.get('x-autoprobe'))
    await response.body?.cancel().catch(() => {})
    return found
  } catch { return false }
}

async function waitForAutoprobeLink(child, timeoutMs, stopped) {
  const reader = child.collected.stdout
  if (!reader) return
  const deadline = Date.now() + timeoutMs
  const pattern = /http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d+\/\?k=[A-Za-z0-9_-]+/
  let offset = 0
  let text = ''
  while (!stopped() && Date.now() < deadline) {
    try {
      const read = reader.readFrom(offset)
      offset = read.nextOffset
      if (read.text) {
        text += read.text
        const match = pattern.exec(text)
        if (match) return match[0]
        if (text.length > 65536) text = text.slice(-8192)
      }
    } catch { return }
    await sleep(150)
  }
}

async function startAutoprobeService({ ctx, baseUrl, settings, signal, onPaired, log }) {
  if (typeof ctx.subprocess?.spawn !== 'function' || signal?.aborted) return
  if (!existsSync(settings.root) || !existsSync(settings.python)) {
    log.warn('autoprobe auto-start skipped: missing %s or %s', settings.root, settings.python)
    return
  }
  let project = settings.project
  if (project && !existsSync(project)) {
    log.warn('autoprobe project not found: %s; starting without a project', project)
    project = ''
  }
  if (await probeAutoprobe(baseUrl, signal)) {
    log.info?.('autoprobe is already running at %s; leaving it alone', baseUrl)
    return
  }
  if (signal?.aborted) return
  let url
  try { url = new URL(baseUrl) } catch { return }
  const host = url.hostname === '[::1]' ? '::1' : url.hostname
  const argv = [
    settings.python, '-B', '-m', 'autoprobe',
    '--host', host, '--port', url.port, '--no-browser', '--device', settings.device,
  ]
  if (project) argv.push(project)
  let child
  try {
    child = ctx.subprocess.spawn({
      argv,
      cwd: settings.root,
      graceMs: 2000,
      stdio: { stdin: 'ignore', stdout: { maxBytes: 65536 }, stderr: { maxBytes: 8192 } },
      env: { PYTHONUNBUFFERED: '1', PYTHONIOENCODING: 'utf-8' },
      signal,
    })
  } catch (error) {
    log.warn('autoprobe could not start: %s', error instanceof Error ? error.message : String(error))
    return
  }
  let exited = false
  let stopping = false
  void child.done.then(outcome => {
    exited = true
    if (stopping) return
    const stderr = child.collected.stderr?.readFrom(0).text.trim()
    log.warn('autoprobe stopped at %s (exit %s): %s', baseUrl, outcome.exitCode ?? outcome.signal, stderr || 'no diagnostic output')
  }).catch(error => {
    exited = true
    if (!stopping) log.warn('autoprobe could not start: %s', error instanceof Error ? error.message : String(error))
  })
  const stop = async () => {
    if (stopping) return
    stopping = true
    try { child.terminate() } catch { /* already gone */ }
    try { await child.waitForExit(AbortSignal.timeout(8000)) } catch { /* provider timeout */ }
  }
  log.info?.('autoprobe starting at %s', baseUrl)
  void (async () => {
    const link = await waitForAutoprobeLink(child, settings.timeoutMs, () => Boolean(signal?.aborted) || exited || stopping)
    if (!link || signal?.aborted || stopping) {
      if (!link && !exited && !stopping) {
        const stderr = child.collected.stderr?.readFrom(0).text.trim()
        log.warn('autoprobe printed no launch link within %s ms: %s', settings.timeoutMs, stderr || 'no diagnostic output')
      }
      return
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const paired = await pairWithAutoprobe(baseUrl, link)
        if (!signal?.aborted && !stopping) {
          onPaired(paired)
          log.info?.('autoprobe started and paired at %s', baseUrl)
        }
        return
      } catch (error) {
        if (attempt === 2) {
          log.warn('autoprobe started but automatic pairing failed: %s', error instanceof Error ? error.message : String(error))
        } else {
          await sleep(500)
        }
      }
    }
  })()
  return { stop }
}

function padTarget(pad) {
  if (!pad || typeof pad !== 'object') return
  const fromParts = typeof pad.ref === 'string' && pad.ref && pad.pin !== undefined && pad.pin !== null
    ? `${pad.ref}-${String(pad.pin)}`
    : ''
  const id = (typeof pad.uid === 'string' && pad.uid.trim()) || fromParts
  const x = Number(pad.x_mm)
  const y = Number(pad.y_mm)
  if (!id || id.length > 128 || /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(id)) return
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  if (x < -1_000_000 || x > 1_000_000 || y < -1_000_000 || y > 1_000_000) return
  return { pad_id: id, x_mm: x, y_mm: y }
}

async function fetchAutoprobeJson(url, signal, timeoutMs = 1800) {
  const timeout = AbortSignal.timeout(timeoutMs)
  try {
    const response = await fetch(url, {
      headers: { accept: 'application/json' },
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (!response.ok || !response.headers.get('x-autoprobe')) {
      await response.body?.cancel().catch(() => {})
      return null
    }
    return await response.json().catch(() => null)
  } catch {
    return null
  }
}

async function resolvePadSelection(baseUrl, selection, signal) {
  if (!selection || typeof selection !== 'object') return
  const base = String(baseUrl).replace(/\/$/, '')
  if (typeof selection.ref === 'string' && selection.ref && selection.pin !== undefined && selection.pin !== null && String(selection.pin) !== '') {
    const params = new URLSearchParams({ ref: selection.ref, pin: String(selection.pin) })
    if (typeof selection.uid === 'string' && selection.uid) params.set('uid', selection.uid)
    return padTarget(await fetchAutoprobeJson(`${base}/api/pin?${params}`, signal))
  }
  if (typeof selection.net === 'string' && selection.net && !selection.ref) {
    const params = new URLSearchParams({ name: selection.net, limit: '1' })
    const info = await fetchAutoprobeJson(`${base}/api/net?${params}`, signal)
    return padTarget(info?.probe_points?.[0])
  }
}

async function sendPadSelection(port, instance, target, signal) {
  const timeout = AbortSignal.timeout(5000)
  const response = await fetch(`http://127.0.0.1:${port}${padSelectionPath}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(target),
    redirect: 'error',
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Pi bridge HTTP ${response.status}${detail ? `: ${detail.slice(0, 160)}` : ''}`)
  }
  if (response.headers.get(instanceHeader) !== instance) {
    await response.body?.cancel().catch(() => {})
    throw new Error('Pi bridge instance mismatch')
  }
  const receipt = await response.json().catch(() => null)
  const confirmed = receipt && receipt.received === true && receipt.pad_id === target.pad_id &&
    Math.abs(Number(receipt.x_mm) - target.x_mm) < 1e-6 &&
    Math.abs(Number(receipt.y_mm) - target.y_mm) < 1e-6
  if (!confirmed) throw new Error('Pi did not confirm the pad coordinates')
  return receipt
}

function startBridge(ctx, { root, python }, port, instance, piBaseUrl) {
  const log = ctx.logger('dsh-pi5')
  let stopping = false
  const child = ctx.subprocess.spawn({
    argv: [python, '-B', '-m', 'bridge.pc_api'],
    cwd: root,
    graceMs: 2000,
    stdio: { stdin: 'ignore', stdout: { maxBytes: 2048 }, stderr: { maxBytes: 4096 } },
    env: {
      BRIDGE_PI_BASE_URL: piBaseUrl,
      BRIDGE_TIMEOUT_SECONDS: process.env.BRIDGE_TIMEOUT_SECONDS || '3',
      BRIDGE_PC_PORT: String(port),
      BRIDGE_PC_INSTANCE: instance,
    },
  })
  void child.done.then(outcome => {
    if (stopping) return
    const stderr = child.collected.stderr?.readFrom(0).text.trim()
    log.warn('Pi FastAPI stopped at 127.0.0.1:%s (exit %s): %s', port, outcome.exitCode ?? outcome.signal, stderr || 'no diagnostic output')
  }).catch(error => {
    if (!stopping) log.warn('Pi FastAPI could not start: %s', error instanceof Error ? error.message : String(error))
  })
  return async () => {
    stopping = true
    child.terminate()
    try {
      const exited = await child.waitForExit(AbortSignal.timeout(8000))
      if (!exited) log.warn('Could not confirm Pi FastAPI shutdown on port %s', port)
    } catch (error) {
      log.warn('Could not confirm Pi FastAPI shutdown: %s', error instanceof Error ? error.message : String(error))
    }
  }
}

function registerMcp(ctx, { root, python }, port, instance) {
  ctx.mcpManager.register('pi5', {
    transport: 'stdio',
    command: python,
    args: ['-B', '-m', 'bridge.mcp_server'],
    cwd: root,
    env: { BRIDGE_PC_PORT: String(port), BRIDGE_PC_INSTANCE: instance },
    startupTimeoutMs: 15000,
    toolCallTimeoutMs: 12000,
  })
}

const endpoints = { health: '/health', status: '/api/v1/status', led: '/api/v1/led', ping: '/api/v1/ping' }
const upstreamCodes = { 403: 'LED_READ_ONLY', 409: 'LED_UNAVAILABLE', 424: 'PI_NOT_CONFIGURED', 422: 'BAD_REQUEST', 502: 'PI_UNREACHABLE', 503: 'LED_UNAVAILABLE', 504: 'PI_UNREACHABLE' }

function reply(res, status, body, extra = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return
  const length = req.headers['content-length']
  // The native Web client supplies a small, fixed-length JSON body.
  if (!/^\d{1,3}$/.test(length || '') || Number(length) > 128) return
  let bytes = 0
  const chunks = []
  try {
    for await (const chunk of req) {
      bytes += chunk.length
      if (bytes > 128) return
      chunks.push(chunk)
    }
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch { /* malformed or cancelled request */ }
}

function project(key, value) {
  if (key === 'health' && value?.ok === true) return { ok: true }
  if (key === 'ping' && value?.value === 'PI_PONG') return { value: value.value }
  if (key === 'status' && typeof value?.hostname === 'string' && typeof value.model === 'string' && Number.isFinite(value.uptime_seconds) && value.uptime_seconds >= 0) {
    return { hostname: value.hostname, model: value.model, uptime_seconds: value.uptime_seconds }
  }
  if (key === 'led' && typeof value?.available === 'boolean' && typeof value.writable === 'boolean' && (typeof value.on === 'boolean' || value.on === null)) {
    return { available: value.available, writable: value.writable, on: value.on }
  }
}

export function apply(ctx, config = {}) {
  const piBaseUrl = normalizePiBaseUrl(config.piBaseUrl ?? defaultPiBaseUrl) ?? ''
  const entry = ctx.fiber.entry
  const editor = ctx.configEditor
  const log = ctx.logger('dsh-pi5')
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/dsh-pi/config',
    async handler(req, res) {
      const rejection = ctx.connection.requestRejection(req)
      if (rejection || req.headers['x-dsh-pi'] !== '1') {
        return reply(res, rejection || 403, { code: 'FORBIDDEN' })
      }
      if (req.method === 'GET') return reply(res, 200, { piBaseUrl })
      if (req.method !== 'PUT') return reply(res, 405, { code: 'BAD_REQUEST' }, { allow: 'GET, PUT' })
      const body = await readJson(req)
      const next = normalizePiBaseUrl(body && Object.keys(body).length === 1 ? body.piBaseUrl : undefined)
      if (!next) return reply(res, 400, { code: 'BAD_REQUEST' })
      if (next === piBaseUrl) return reply(res, 200, { piBaseUrl })
      try {
        await editor.edit(entry, current => ({ ...current, piBaseUrl: next }))
        return reply(res, 200, { piBaseUrl: next })
      } catch (error) {
        log.warn('Could not save Pi configuration: %s', error instanceof Error ? error.message : String(error))
        return reply(res, 500, { code: 'CONFIG_SAVE_FAILED' })
      }
    },
  }))
  // ---------------------------------------------------------------- autoprobe
  // The flying-probe section lives in the same Pi panel and uses the same host
  // guard, config editor and route namespace.  Only fixed loopback autoprobe
  // paths are forwarded; the operator token obtained by pairing stays in this
  // process and never reaches the browser.
  const autoprobeBaseUrl = normalizeAutoprobeBaseUrl(config.autoprobeBaseUrl ?? defaultAutoprobeBaseUrl) ?? defaultAutoprobeBaseUrl
  let autoprobeSession = null
  const autoprobeAutoStart = config.autoprobeAutoStart !== false && config.autoprobeAutoStart !== 'false'
  const autoprobeLaunch = autoprobeLaunchSettings(config)
  const autoprobeProxy = createAutoprobeProxy({
    getBaseUrl: () => autoprobeBaseUrl,
    getSession: () => autoprobeSession,
    clearSession: () => { autoprobeSession = null },
    logger: log,
  })
  const autoprobeGuard = req => {
    const rejection = ctx.connection.requestRejection(req)
    if (rejection || req.headers['x-dsh-pi'] !== '1') return rejection || 403
    return 0
  }
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/dsh-pi/autoprobe/config',
    async handler(req, res) {
      const denied = autoprobeGuard(req)
      if (denied) return reply(res, denied, { code: 'FORBIDDEN' })
      if (req.method === 'GET') {
        return reply(res, 200, {
          baseUrl: autoprobeBaseUrl,
          paired: Boolean(autoprobeSession),
          version: autoprobeSession?.version ?? null,
          autoStart: autoprobeAutoStart,
        })
      }
      if (req.method !== 'PUT') return reply(res, 405, { code: 'BAD_REQUEST' }, { allow: 'GET, PUT' })
      let body
      try { body = await readJsonBody(req, 2048) } catch {
        return reply(res, 400, { code: 'BAD_REQUEST' })
      }
      const next = normalizeAutoprobeBaseUrl(Object.keys(body).length === 1 ? body.baseUrl : undefined)
      if (!next) return reply(res, 400, { code: 'BAD_REQUEST' })
      if (next === autoprobeBaseUrl) {
        return reply(res, 200, { baseUrl: next, paired: Boolean(autoprobeSession), version: autoprobeSession?.version ?? null })
      }
      try {
        await editor.edit(entry, current => ({ ...current, autoprobeBaseUrl: next }))
        autoprobeSession = null
        return reply(res, 200, { baseUrl: next, paired: false, version: null })
      } catch (error) {
        log.warn('Could not save autoprobe address: %s', error instanceof Error ? error.message : String(error))
        return reply(res, 500, { code: 'CONFIG_SAVE_FAILED' })
      }
    },
  }))
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/dsh-pi/autoprobe/pair',
    async handler(req, res) {
      const denied = autoprobeGuard(req)
      if (denied) return reply(res, denied, { code: 'FORBIDDEN' })
      if (req.method !== 'POST') return reply(res, 405, { code: 'BAD_REQUEST' }, { allow: 'POST' })
      let body
      try { body = await readJsonBody(req, 2048) } catch {
        return reply(res, 400, { code: 'BAD_REQUEST' })
      }
      if (Object.keys(body).length !== 1 || typeof body.launch !== 'string') {
        return reply(res, 400, { code: 'BAD_REQUEST' })
      }
      try {
        const paired = await pairWithAutoprobe(autoprobeBaseUrl, body.launch)
        autoprobeSession = { ...paired, baseUrl: autoprobeBaseUrl }
        return reply(res, 200, { paired: true, baseUrl: autoprobeBaseUrl, version: paired.version })
      } catch (error) {
        const status = Number.isInteger(error?.status) ? error.status : 500
        log.warn('autoprobe pairing failed: %s', error instanceof Error ? error.message : String(error))
        return reply(res, status, { code: String(error?.code || 'PAIR_FAILED'), message: String(error?.message || '') })
      }
    },
  }))
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: '/dsh-pi/autoprobe/unpair',
    async handler(req, res) {
      const denied = autoprobeGuard(req)
      if (denied) return reply(res, denied, { code: 'FORBIDDEN' })
      if (req.method !== 'POST') return reply(res, 405, { code: 'BAD_REQUEST' }, { allow: 'POST' })
      autoprobeSession = null
      return reply(res, 200, { paired: false })
    },
  }))
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix', path: autoprobeApiPrefix.replace(/\/$/, ''),
    async handler(req, res) {
      const denied = autoprobeGuard(req)
      if (denied) return reply(res, denied, { code: 'FORBIDDEN' })
      return autoprobeProxy.handle(req, res)
    },
  }))
  if (autoprobeAutoStart) {
    ctx.effect(() => {
      if (typeof ctx.subprocess?.spawn !== 'function') return () => {}
      const controller = new AbortController()
      let disposed = false
      const starting = startAutoprobeService({
        ctx,
        baseUrl: autoprobeBaseUrl,
        settings: autoprobeLaunch,
        signal: controller.signal,
        log,
        onPaired: paired => {
          if (!disposed) autoprobeSession = { ...paired, baseUrl: autoprobeBaseUrl }
        },
      }).then(handle => {
        if (!handle) return null
        if (disposed) return handle.stop().then(() => null)
        return handle
      }).catch(error => {
        log.warn('autoprobe auto-start failed: %s', error instanceof Error ? error.message : String(error))
        return null
      })
      return () => {
        disposed = true
        controller.abort()
        return starting.then(handle => handle?.stop()).catch(() => {})
      }
    }, 'dsh-pi5: autoprobe service')
  }

  const rawPort = process.env.BRIDGE_PC_PORT || '8765'
  const port = Number(rawPort)
  const configured = /^\d+$/.test(rawPort) && Number.isInteger(port) && port > 0 && port < 65536
  const instance = randomUUID()
  if (configured) {
    try {
      const launch = pythonLaunch()
      try {
        ctx.effect(() => startBridge(ctx, launch, port, instance, piBaseUrl))
      } catch (error) {
        log.warn('Could not start Pi FastAPI: %s', error instanceof Error ? error.message : String(error))
      }
      registerMcp(ctx, launch, port, instance)
    } catch (error) {
      log.warn('Could not register the pi5 MCP server: %s', error instanceof Error ? error.message : String(error))
    }
  } else {
    log.warn('BRIDGE_PC_PORT must be a port number between 1 and 65535')
  }
  if (configured) {
    ctx.effect(() => {
      const controller = new AbortController()
      let running = false
      let sent = ''
      let problem = ''
      const report = message => {
        if (message === problem) return
        problem = message
        log.warn('Could not relay pad selection to Pi: %s', message)
      }
      async function tick() {
        if (running || controller.signal.aborted) return
        running = true
        try {
          const body = await fetchAutoprobeJson(`${autoprobeBaseUrl}/api/selection`, controller.signal, 1500)
          if (controller.signal.aborted) return
          const target = await resolvePadSelection(autoprobeBaseUrl, body?.selection, controller.signal)
          if (!target) {
            sent = ''
            return
          }
          const signature = `${target.pad_id}|${target.x_mm}|${target.y_mm}`
          if (signature === sent) return
          await sendPadSelection(port, instance, target, controller.signal)
          sent = signature
          problem = ''
        } catch (error) {
          if (!controller.signal.aborted) report(error instanceof Error ? error.message : String(error))
        } finally {
          running = false
        }
      }
      const initial = setTimeout(() => { void tick() }, 1500)
      const timer = setInterval(() => { void tick() }, 1000)
      return () => {
        controller.abort()
        clearTimeout(initial)
        clearInterval(timer)
      }
    }, 'dsh-pi5: pad selection relay')
  }
  for (const [key, path] of Object.entries(endpoints)) {
    ctx.effect(() => ctx.webServer.register({
      kind: 'exact', path: `/dsh-pi/${key}`,
      async handler(req, res) {
        const put = req.method === 'PUT' && key === 'led'
        const rejection = ctx.connection.requestRejection(req)
        if (rejection || req.headers['x-dsh-pi'] !== '1') return reply(res, rejection || 403, { code: 'FORBIDDEN' })
        if (req.method !== 'GET' && !put) return reply(res, 405, { code: 'BAD_REQUEST' }, { allow: key === 'led' ? 'GET, PUT' : 'GET' })
        if (!configured) return reply(res, 503, { code: 'NOT_CONFIGURED' })
        const body = put ? await readJson(req) : undefined
        if (put && (!body || Object.keys(body).length !== 1 || typeof body.on !== 'boolean')) return reply(res, 400, { code: 'BAD_REQUEST' })
        try {
          const upstream = await fetch(`http://127.0.0.1:${port}${path}`, {
            method: put ? 'PUT' : 'GET',
            headers: put ? { 'content-type': 'application/json' } : undefined,
            body: put ? JSON.stringify(body) : undefined,
            redirect: 'error',
            signal: AbortSignal.timeout(11000),
          })
          if (upstream.headers.get(instanceHeader) !== instance) {
            await upstream.body?.cancel().catch(() => {})
            return reply(res, 503, { code: 'BRIDGE_UNREACHABLE' })
          }
          if (!upstream.ok) {
            await upstream.body?.cancel().catch(() => {})
            const code = (key !== 'health' && upstreamCodes[upstream.status]) || 'BAD_RESPONSE'
            return reply(res, code === 'BAD_RESPONSE' ? 502 : upstream.status, { code })
          }
          const value = await upstream.json().catch(() => null)
          const projected = project(key, value)
          if (!projected) return reply(res, 502, { code: 'BAD_RESPONSE' })
          return reply(res, 200, projected)
        } catch {
          return reply(res, 503, { code: 'BRIDGE_UNREACHABLE' })
        }
      },
    }))
  }
}

export { autoprobeLaunchSettings, padTarget, resolvePadSelection, sendPadSelection, startAutoprobeService, waitForAutoprobeLink }
