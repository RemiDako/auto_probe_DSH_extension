/**
 * Minimal read-only SQLite reader for EasyEDA Pro `.eprj` / `.eprj2` local
 * project databases (offline client storage).
 *
 * Supports the table B-tree pages and record format needed to reach the
 * document text stored in the database: varint decoding, record serial
 * types, and payload overflow chains. Index b-trees, WITHOUT ROWID tables and
 * writes are out of scope.
 */

const SQLITE_MAGIC = 'SQLite format 3\u0000'

export function isSqliteBuffer(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length >= 100 &&
    buffer.toString('latin1', 0, 16) === SQLITE_MAGIC
}

function readVarint(buffer, offset) {
  let value = 0
  for (let i = 0; i < 8; i++) {
    const byte = buffer[offset + i]
    if (byte === undefined) return { value, length: i }
    value = value * 128 + (byte & 0x7f)
    if ((byte & 0x80) === 0) return { value, length: i + 1 }
  }
  const last = buffer[offset + 8] ?? 0
  return { value: value * 256 + last, length: 9 }
}

function readPageSize(buffer) {
  const raw = buffer.readUInt16BE(16)
  return raw === 1 ? 65536 : raw
}

function readUsableSize(buffer) {
  return readPageSize(buffer) - buffer[20]
}

function pageHeaderOffset(pageNo) {
  return pageNo === 1 ? 100 : 0
}

function readPayload(buffer, cellOffset, pageSize, usable) {
  const payloadLength = readVarint(buffer, cellOffset)
  const rowid = readVarint(buffer, cellOffset + payloadLength.length)
  const dataOffset = cellOffset + payloadLength.length + rowid.length
  const total = payloadLength.value
  const maxLocal = usable - 35
  const minLocal = Math.floor((usable - 12) * 32 / 255) - 23

  let local = total
  if (total > maxLocal) {
    local = minLocal + (total - minLocal) % (usable - 4)
    if (local > maxLocal) local = minLocal
  }
  if (dataOffset + local > buffer.length) return null

  const parts = [buffer.subarray(dataOffset, dataOffset + local)]
  let remaining = total - local
  if (remaining > 0) {
    if (dataOffset + local + 4 > buffer.length) return null
    let page = buffer.readUInt32BE(dataOffset + local)
    let guard = 0
    while (remaining > 0 && page !== 0 && guard++ < 100000) {
      const pageStart = (page - 1) * pageSize
      if (pageStart + 4 > buffer.length) return null
      const next = buffer.readUInt32BE(pageStart)
      const take = Math.min(remaining, usable - 4)
      parts.push(buffer.subarray(pageStart + 4, pageStart + 4 + take))
      remaining -= take
      page = next
    }
    if (remaining > 0) return null
  }
  return Buffer.concat(parts, total)
}

export function parseRecord(payload) {
  if (!Buffer.isBuffer(payload) || payload.length === 0) return []
  const headerSize = readVarint(payload, 0)
  const serials = []
  let cursor = headerSize.length
  while (cursor < headerSize.value && cursor < payload.length) {
    const serial = readVarint(payload, cursor)
    serials.push(serial.value)
    cursor += serial.length
  }

  const values = []
  let at = headerSize.value
  for (const serial of serials) {
    if (serial === 0) { values.push(null); continue }
    if (serial === 8) { values.push(0); continue }
    if (serial === 9) { values.push(1); continue }
    if (serial >= 1 && serial <= 6) {
      const size = [0, 1, 2, 3, 4, 6, 8][serial]
      if (at + size > payload.length) return values
      let value = 0
      for (let i = 0; i < size; i++) value = value * 256 + payload[at + i]
      if (payload[at] & 0x80) value -= 2 ** (size * 8)
      values.push(value)
      at += size
      continue
    }
    if (serial === 7) {
      if (at + 8 > payload.length) return values
      values.push(payload.readDoubleBE(at))
      at += 8
      continue
    }
    if (serial >= 12) {
      const isBlob = serial % 2 === 0
      const size = isBlob ? (serial - 12) / 2 : (serial - 13) / 2
      if (at + size > payload.length) return values
      const raw = payload.subarray(at, at + size)
      values.push(isBlob ? raw : raw.toString('utf8'))
      at += size
      continue
    }
    values.push(null)
  }
  return values
}

function traverseTable(buffer, rootPage, pageSize, usable, output, depth) {
  if (depth > 64 || rootPage <= 0) return
  const pageStart = (rootPage - 1) * pageSize
  const header = pageStart + pageHeaderOffset(rootPage)
  if (header + 8 > buffer.length) return
  const type = buffer[header]
  const cellCount = buffer.readUInt16BE(header + 3)

  if (type === 0x0D) {
    const cellArray = header + 8
    for (let i = 0; i < cellCount; i++) {
      if (cellArray + i * 2 + 2 > buffer.length) return
      const cellOffset = pageStart + buffer.readUInt16BE(cellArray + i * 2)
      const payload = readPayload(buffer, cellOffset, pageSize, usable)
      if (payload) output.push(payload)
    }
    return
  }
  if (type === 0x05) {
    const cellArray = header + 12
    for (let i = 0; i < cellCount; i++) {
      if (cellArray + i * 2 + 2 > buffer.length) return
      const cellOffset = pageStart + buffer.readUInt16BE(cellArray + i * 2)
      if (cellOffset + 4 > buffer.length) return
      const child = buffer.readUInt32BE(cellOffset)
      traverseTable(buffer, child, pageSize, usable, output, depth + 1)
    }
    const rightChild = buffer.readUInt32BE(header + 8)
    traverseTable(buffer, rightChild, pageSize, usable, output, depth + 1)
  }
}

/**
 * Read every row of every ordinary table.
 * @returns {{ table: string, values: unknown[] }[]}
 */
export function readTableRows(buffer) {
  if (!isSqliteBuffer(buffer)) throw Object.assign(new Error('Not a SQLite database'), { code: 'PCB_INVALID' })
  const pageSize = readPageSize(buffer)
  const usable = readUsableSize(buffer)
  if (!Number.isInteger(pageSize) || pageSize < 512 || pageSize > 65536) {
    throw Object.assign(new Error('Invalid SQLite page size'), { code: 'PCB_INVALID' })
  }

  const masterPayloads = []
  traverseTable(buffer, 1, pageSize, usable, masterPayloads, 0)
  const tables = []
  for (const payload of masterPayloads) {
    const row = parseRecord(payload)
    if (row[0] === 'table' && typeof row[1] === 'string' && typeof row[3] === 'number' && row[3] > 0) {
      tables.push({ name: row[1], rootPage: row[3], sql: typeof row[4] === 'string' ? row[4] : '' })
    }
  }

  const rows = []
const COLUMN_KEYWORDS = new Set([
  'PRIMARY', 'FOREIGN', 'CONSTRAINT', 'UNIQUE', 'CHECK', 'KEY', 'INDEX', 'REFERENCES',
])

function columnNames(sql) {
  if (typeof sql !== 'string') return []
  const open = sql.indexOf('(')
  const close = sql.lastIndexOf(')')
  if (open < 0 || close < open) return []
  const body = sql.slice(open + 1, close)
  const names = []
  let depth = 0
  let quoted = false
  let current = ''
  const push = () => {
    const match = current.trim().match(/^(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|(\w+))/)
    const name = match ? (match[1] || match[2] || match[3] || match[4]) : ''
    if (name && !COLUMN_KEYWORDS.has(name.toUpperCase())) names.push(name)
    current = ''
  }
  for (const ch of body) {
    if (ch === '"') quoted = !quoted
    if (quoted) { current += ch; continue }
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) { push(); continue }
    current += ch
  }
  if (current.trim()) push()
  return names
}

  for (const table of tables) {
    if (/WITHOUT\s+ROWID/i.test(table.sql)) continue
    const columns = columnNames(table.sql)
    const payloads = []
    traverseTable(buffer, table.rootPage, pageSize, usable, payloads, 0)
    for (const payload of payloads) rows.push({ table: table.name, columns, values: parseRecord(payload) })
  }
  return rows
}
