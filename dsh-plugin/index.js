import { randomUUID } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { isIPv4 } from 'node:net'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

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

function pythonLaunch() {
  // Local bundle installation links this directory into the DSH profile.
  const root = process.env.BRIDGE_WORKSPACE || dirname(dirname(realpathSync(fileURLToPath(import.meta.url))))
  const python = process.env.BRIDGE_MCP_PYTHON || (process.platform === 'win32'
    ? join(root, '.venv', 'Scripts', 'python.exe')
    : join(root, '.venv', 'bin', 'python'))
  return { root, python }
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

function writeOrigin(req) {
  const { origin, host } = req.headers
  if (typeof origin !== 'string' || typeof host !== 'string') return false
  try {
    const parsed = new URL(origin)
    return ['http:', 'https:'].includes(parsed.protocol) && parsed.host === host && parsed.origin === origin
  } catch { return false }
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
      const admission = ctx.connection.admit(req)
      if (admission.rejection || admission.peer !== ctx.connection.browserPeer || req.headers['x-dsh-pi'] !== '1' || (req.method === 'PUT' && !writeOrigin(req))) {
        return reply(res, admission.rejection || 403, { code: 'FORBIDDEN' })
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
  for (const [key, path] of Object.entries(endpoints)) {
    ctx.effect(() => ctx.webServer.register({
      kind: 'exact', path: `/dsh-pi/${key}`,
      async handler(req, res) {
        const put = req.method === 'PUT' && key === 'led'
        const rejection = ctx.connection.requestRejection(req)
        if (rejection || req.headers['x-dsh-pi'] !== '1' || (put && !writeOrigin(req))) return reply(res, rejection || 403, { code: 'FORBIDDEN' })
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
