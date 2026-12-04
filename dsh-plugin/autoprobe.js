/* Host-side bridge to the autoprobe desktop app.
 *
 * The sidebar never talks to autoprobe directly.  It calls fixed routes on the
 * DSH host (under /dsh-pi/autoprobe, beside the Pi bridge routes), which forwards
 * them to a loopback autoprobe process.  The app's operator token is obtained
 * once, through the launch link (`?k=...`) that autoprobe prints at startup, and
 * is kept in this process's memory only: the browser never sees it, and it is
 * never written to disk.
 */
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

export const defaultAutoprobeBaseUrl = 'http://127.0.0.1:8775'
export const autoprobeApiPrefix = '/dsh-pi/autoprobe/api/'

const launchKeyPattern = /^[A-Za-z0-9_-]{8,128}$/
const jsonLimit = 8 * 1024 * 1024
const svgLimit = 64 * 1024 * 1024
const requestBodyLimit = 64 * 1024
const queryLimit = 4096

export function httpError(status, code, message) {
  return Object.assign(new Error(message || code), { status, code })
}

export function normalizeAutoprobeBaseUrl(value) {
  if (typeof value !== 'string') return
  let url
  try { url = new URL(value.trim()) } catch { return }
  if (url.protocol !== 'http:') return
  if (url.username || url.password) return
  if (url.pathname !== '/' || url.search || url.hash) return
  const host = url.hostname
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(host)) return
  const port = Number(url.port)
  if (!/^\d{1,5}$/.test(url.port) || !Number.isInteger(port) || port < 1 || port > 65535) return
  return `http://${host}:${port}`
}

/** The key alone, or the full `?k=...` link autoprobe printed, for the configured app. */
export function parseLaunchLink(value, baseUrl) {
  if (typeof value !== 'string' || !value.trim()) return
  const text = value.trim()
  if (launchKeyPattern.test(text)) return { key: text }
  let url
  try { url = new URL(text) } catch { return }
  if (url.protocol !== 'http:') return
  if (url.username || url.password) return
  if (!sameLoopbackOrigin(url, baseUrl)) return
  if (url.pathname !== '/' || url.hash) return
  if (url.searchParams.getAll('k').length !== 1) return
  for (const name of url.searchParams.keys()) if (name !== 'k') return
  const key = url.searchParams.get('k')
  if (!launchKeyPattern.test(key || '')) return
  return { key }
}

function sameLoopbackOrigin(url, baseUrl) {
  if (url.origin === baseUrl) return true
  let base
  try { base = new URL(baseUrl) } catch { return false }
  const loopback = host => host === '127.0.0.1' || host === 'localhost' || host === '[::1]'
  return url.protocol === 'http:' && base.protocol === 'http:' && url.port === base.port &&
    loopback(url.hostname) && loopback(base.hostname)
}

export function extractUiToken(html) {
  if (typeof html !== 'string') return
  const match = /window\.UI_TOKEN\s*=\s*"([A-Za-z0-9_-]{8,128})"/.exec(html)
  return match ? match[1] : undefined
}

/** Fixed allowlist: the autoprobe API paths this bridge exposes, nothing else. */
export function matchAutoprobeApi(method, rest) {
  if (typeof rest !== 'string' || !rest || rest.includes('%') || rest.includes('..')) return
  const json = (allow, operator = false) => ({ type: 'json', allow, operator })
  if (rest === 'project') return json(['GET'])
  if (rest === 'project/open') return json(['POST'])
  if (rest === 'board.svg') return { type: 'svg', allow: ['GET'], operator: false }
  if (/^sheets\/\d{1,3}\.svg$/.test(rest)) return { type: 'svg', allow: ['GET'], operator: false }
  if (['search', 'component', 'net', 'pin', 'selection', 'measurements', 'whoami'].includes(rest)) return json(['GET'])
  if (rest === 'select') return json(['POST'])
  if (rest === 'plan') return json(['POST'])
  if (rest === 'jobs') return json(['GET', 'POST'])
  if (/^jobs\/[A-Za-z0-9_-]{1,64}$/.test(rest)) return json(['GET'])
  const action = /^jobs\/([A-Za-z0-9_-]{1,64})\/(approve|reject|cancel)$/.exec(rest)
  if (action) return json(['POST'], action[2] !== 'cancel')
  if (rest === 'device') return { type: 'json', allow: ['GET', 'PUT'], operator: false, operatorMethods: ['PUT'] }
  if (rest === 'device/reset') return json(['POST'], true)
  if (rest === 'settings') return { type: 'json', allow: ['GET', 'PUT'], operator: false, operatorMethods: ['PUT'] }
  if (rest === 'estop') return json(['POST'])
  if (rest === 'events') return { type: 'events', allow: ['GET'], operator: false }
  return
}

function replyJson(res, status, body, extra = {}) {
  if (res.headersSent) { res.end(); return }
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  })
  res.end(JSON.stringify(body))
}

function replyError(res, status, code, message, extra = {}) {
  replyJson(res, status, { ok: false, error: { code, message, retryable: false } }, extra)
}

export async function readJsonBody(req, limit) {
  const type = req.headers['content-type'] || ''
  if (type && !/^application\/json(?:\s*;|$)/i.test(type)) {
    throw httpError(415, 'BAD_REQUEST', '请求需要 application/json。')
  }
  const declared = req.headers['content-length']
  if (declared !== undefined && (!/^\d{1,9}$/.test(declared) || Number(declared) > limit)) {
    throw httpError(413, 'BODY_TOO_LARGE', '请求体太大。')
  }
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw httpError(413, 'BODY_TOO_LARGE', '请求体太大。')
    chunks.push(chunk)
  }
  if (!size) return {}
  let value
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch {
    throw httpError(400, 'BAD_REQUEST', '请求不是有效的 JSON。')
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw httpError(400, 'BAD_REQUEST', '请求需要是一个 JSON 对象。')
  }
  return value
}

/** Exchange the launch link for the operator token.  The token stays on this side. */
export async function pairWithAutoprobe(baseUrl, launch, fetchImpl = globalThis.fetch) {
  const parsed = parseLaunchLink(launch, baseUrl)
  if (!parsed) throw httpError(400, 'BAD_LAUNCH', '请粘贴 autoprobe 启动时打印的带 ?k= 的链接。')
  let opened
  try {
    opened = await fetchImpl(`${baseUrl}/?k=${encodeURIComponent(parsed.key)}`, {
      redirect: 'manual',
      headers: { accept: 'text/html' },
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw httpError(503, 'AUTOPROBE_UNREACHABLE', '连不上 autoprobe 上位机。')
  }
  const version = opened.headers.get('x-autoprobe')
  if (!version) throw httpError(502, 'NOT_AUTOPROBE', '这个地址上的程序不是 autoprobe。')
  if (opened.status === 401 || opened.status === 403) {
    await opened.body?.cancel().catch(() => {})
    throw httpError(401, 'PAIR_REJECTED', 'autoprobe 拒绝了这条启动链接。链接每次启动都会变，请用最新的那条。')
  }
  if (opened.status !== 303 || !/autoprobe_operator=/.test(opened.headers.get('set-cookie') || '')) {
    await opened.body?.cancel().catch(() => {})
    throw httpError(502, 'BAD_RESPONSE', 'autoprobe 没有返回预期的配对应答。')
  }
  const cookie = (opened.headers.get('set-cookie') || '').split(';')[0]
  if (!/^autoprobe_operator=[A-Za-z0-9_-]{8,128}$/.test(cookie)) {
    await opened.body?.cancel().catch(() => {})
    throw httpError(502, 'BAD_RESPONSE', 'autoprobe 返回的配对凭据格式不对。')
  }
  await opened.body?.cancel().catch(() => {})
  let page
  try {
    page = await fetchImpl(`${baseUrl}/`, {
      headers: { accept: 'text/html', cookie },
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw httpError(503, 'AUTOPROBE_UNREACHABLE', '配对时连不上 autoprobe 上位机。')
  }
  if (!page.ok || !page.headers.get('x-autoprobe')) {
    await page.body?.cancel().catch(() => {})
    throw httpError(502, 'NOT_AUTOPROBE', '这个地址上的程序不是 autoprobe。')
  }
  const declared = Number(page.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > 1024 * 1024) {
    await page.body?.cancel().catch(() => {})
    throw httpError(502, 'BAD_RESPONSE', 'autoprobe 的操作界面比预期大。')
  }
  const html = await page.text()
  if (html.length > 1024 * 1024) throw httpError(502, 'BAD_RESPONSE', 'autoprobe 的操作界面比预期大。')
  const token = extractUiToken(html)
  if (!token) throw httpError(403, 'PAIR_REJECTED', 'autoprobe 没有接受这次配对。请用最新的启动链接重试。')
  return { token, version }
}

/**
 * Build the request handler for `/dsh-pi/autoprobe/api/*`.
 * `getSession()` returns `{ token }` for the paired operator, or null.
 */
export function createAutoprobeProxy({ getBaseUrl, getSession, clearSession, logger = console }) {
  return {
    async handle(req, res) {
      try {
        await forward(req, res)
      } catch (error) {
        const status = Number.isInteger(error?.status) ? error.status : 500
        if (status >= 500) logger.warn?.('autoprobe proxy: %s', error instanceof Error ? error.message : String(error))
        replyError(res, status, error?.code || 'INTERNAL_ERROR',
          status >= 500 ? 'autoprobe 代理内部错误。' : String(error?.message || error))
      }
    },
  }

  async function forward(req, res) {
    if (!['GET', 'POST', 'PUT'].includes(req.method)) {
      return replyError(res, 405, 'METHOD_NOT_ALLOWED', '不支持这个请求方法。', { allow: 'GET, POST, PUT' })
    }
    const url = new URL(req.url, 'http://localhost')
    if (!url.pathname.startsWith(autoprobeApiPrefix)) return replyError(res, 404, 'NOT_FOUND', '没有这个接口。')
    const rest = url.pathname.slice(autoprobeApiPrefix.length)
    const route = matchAutoprobeApi(req.method, rest)
    if (!route) return replyError(res, 404, 'NOT_FOUND', '没有这个接口。')
    if (!route.allow.includes(req.method)) {
      return replyError(res, 405, 'METHOD_NOT_ALLOWED', '不支持这个请求方法。', { allow: route.allow.join(', ') })
    }
    if (url.search.length > queryLimit) return replyError(res, 414, 'QUERY_TOO_LONG', '查询参数太长。')
    const baseUrl = normalizeAutoprobeBaseUrl(getBaseUrl())
    if (!baseUrl) return replyError(res, 503, 'AUTOPROBE_NOT_CONFIGURED', '还没有配置 autoprobe 地址。')
    const session = getSession()
    const needsOperator = Boolean(route.operator || route.operatorMethods?.includes(req.method))
    if (needsOperator && !session) {
      return replyError(res, 403, 'PAIR_REQUIRED', '这个操作需要先在侧栏配对 autoprobe。')
    }
    const upstreamUrl = `${baseUrl}/api/${rest}${url.search}`

    if (route.type === 'events') return streamEvents(req, res, upstreamUrl, session)

    let body
    if (req.method === 'POST' || req.method === 'PUT') {
      body = await readJsonBody(req, requestBodyLimit)
    }
    const headers = { accept: route.type === 'svg' ? 'image/svg+xml' : 'application/json' }
    if (body !== undefined) headers['content-type'] = 'application/json'
    if (session?.token) headers['x-autoprobe-token'] = session.token

    let upstream
    try {
      upstream = await fetch(upstreamUrl, {
        method: req.method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
      })
    } catch (error) {
      const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
      return replyError(res, 503, timedOut ? 'AUTOPROBE_TIMEOUT' : 'AUTOPROBE_UNREACHABLE',
        timedOut ? 'autoprobe 响应超时。' : '连不上 autoprobe 上位机。启动它之后再试。')
    }
    if (!upstream.headers.get('x-autoprobe')) {
      await upstream.body?.cancel().catch(() => {})
      return replyError(res, 502, 'NOT_AUTOPROBE', '这个地址上的程序不是 autoprobe。')
    }
    const limit = route.type === 'svg' ? svgLimit : jsonLimit
    let bytes
    try {
      const declared = Number(upstream.headers.get('content-length'))
      if (Number.isFinite(declared) && declared > limit) {
        await upstream.body?.cancel().catch(() => {})
        return replyError(res, 502, 'RESPONSE_TOO_LARGE', 'autoprobe 的应答太大。')
      }
      bytes = Buffer.from(await upstream.arrayBuffer())
      if (bytes.length > limit) return replyError(res, 502, 'RESPONSE_TOO_LARGE', 'autoprobe 的应答太大。')
    } catch {
      return replyError(res, 502, 'BAD_RESPONSE', '读取 autoprobe 的应答失败。')
    }
    if (rest === 'whoami') {
      try {
        const parsed = JSON.parse(bytes.toString('utf8'))
        if (parsed?.operator === false) clearSession?.()
      } catch { /* not the expected whoami body */ }
    }
    if (needsOperator && upstream.status === 403) {
      try {
        const parsed = JSON.parse(bytes.toString('utf8'))
        if (parsed?.error?.code === 'operator_only') clearSession?.()
      } catch { /* not the expected error body */ }
    }
    const type = upstream.headers.get('content-type') || (route.type === 'svg' ? 'image/svg+xml' : 'application/json')
    res.writeHead(upstream.status, {
      'content-type': type,
      'content-length': bytes.length,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    })
    res.end(bytes)
  }

  async function streamEvents(req, res, upstreamUrl, session) {
    const stop = new AbortController()
    const abort = () => stop.abort()
    res.on('close', abort)
    let upstream
    try {
      upstream = await fetch(upstreamUrl, {
        headers: {
          accept: 'text/event-stream',
          ...(session?.token ? { 'x-autoprobe-token': session.token } : {}),
        },
        redirect: 'error',
        signal: stop.signal,
      })
    } catch {
      res.off('close', abort)
      return replyError(res, 503, 'AUTOPROBE_UNREACHABLE', '连不上 autoprobe 上位机。')
    }
    if (!upstream.ok || !upstream.body || !upstream.headers.get('x-autoprobe')) {
      await upstream.body?.cancel().catch(() => {})
      res.off('close', abort)
      return replyError(res, 502, 'BAD_RESPONSE', 'autoprobe 的事件流不可用。')
    }
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store',
      'x-accel-buffering': 'no',
      connection: 'keep-alive',
    })
    try {
      await pipeline(Readable.fromWeb(upstream.body), res)
    } catch {
      // The browser went away; autoprobe will drop the stream too.
    } finally {
      res.off('close', abort)
      if (!res.writableEnded) res.end()
    }
  }
}
