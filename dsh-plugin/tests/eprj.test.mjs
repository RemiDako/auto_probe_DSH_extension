import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseEasyEdaEprj } from '../pcb.js'

const PRO_DOC = [
  '["HEAD", { "originX":100, "originY":50, "unit":"mm" }]',
  '["PAD", "pad1", 0, "GND", 1, "1", 200, 100, 0, ["ROUND", 0, 0], ["RECT", 1, 1]]',
  '["PAD", "pad2", 0, "VCC", 2, "2", 300, 150, 0, ["ROUND", 0, 0], ["RECT", 1, 1]]',
  '["LINE", "l1", 0, "GND", 1, 200, 100, 300, 150, 0.2]',
].join('\n')

function encodeVarint(value) {
  if (value <= 0x7f) return [value]
  const groups = []
  let v = value
  while (v > 0) {
    groups.unshift(v & 0x7f)
    v = Math.floor(v / 128)
  }
  for (let i = 0; i < groups.length - 1; i++) groups[i] |= 0x80
  return groups
}

function encodeRecord(values) {
  const serials = []
  const data = []
  for (const value of values) {
    if (value === null || value === undefined) {
      serials.push(0)
      continue
    }
    if (typeof value === 'number') {
      if (value >= -128 && value <= 127) {
        serials.push(1)
        data.push(Buffer.from([value & 0xff]))
      } else {
        serials.push(4)
        const buffer = Buffer.alloc(4)
        buffer.writeInt32BE(value)
        data.push(buffer)
      }
      continue
    }
    const text = Buffer.from(String(value), 'utf8')
    serials.push(13 + text.length * 2)
    data.push(text)
  }
  const serialBytes = serials.flatMap(encodeVarint)
  let headerLength = 1 + serialBytes.length
  let sizeBytes = encodeVarint(headerLength)
  while (sizeBytes.length + serialBytes.length !== headerLength) {
    headerLength = sizeBytes.length + serialBytes.length
    sizeBytes = encodeVarint(headerLength)
  }
  return Buffer.concat([Buffer.from([...sizeBytes, ...serialBytes]), ...data])
}

function buildSqlite(docText) {
  const pageSize = 4096
  const usable = pageSize
  const maxLocal = usable - 35
  const minLocal = Math.floor((usable - 12) * 32 / 255) - 23
  const payload = encodeRecord([docText])

  let localLength = payload.length
  if (payload.length > maxLocal) {
    localLength = minLocal + (payload.length - minLocal) % (usable - 4)
    if (localLength > maxLocal) localLength = minLocal
  }
  const restBytes = payload.length - localLength
  const overflowCount = restBytes > 0 ? Math.ceil(restBytes / (usable - 4)) : 0
  const totalPages = 2 + overflowCount
  const pages = Array.from({ length: totalPages }, () => Buffer.alloc(pageSize))

  pages[0].write('SQLite format 3\u0000', 0, 'latin1')
  pages[0].writeUInt16BE(pageSize, 16)
  pages[0][20] = 0
  pages[0].writeUInt32BE(totalPages, 32)

  const placeLeafCell = (page, headerOffset, cell) => {
    const offset = page.length - cell.length
    cell.copy(page, offset)
    page[headerOffset] = 0x0d
    page.writeUInt16BE(0, headerOffset + 1)
    page.writeUInt16BE(1, headerOffset + 3)
    page.writeUInt16BE(offset, headerOffset + 5)
    page.writeUInt16BE(offset, headerOffset + 8)
  }

  const master = encodeRecord(['table', 'files', 'files', 2, 'CREATE TABLE files(data TEXT)'])
  placeLeafCell(pages[0], 100, Buffer.concat([
    Buffer.from(encodeVarint(master.length)),
    Buffer.from(encodeVarint(1)),
    master,
  ]))

  const lengthBytes = Buffer.from(encodeVarint(payload.length))
  const rowidBytes = Buffer.from(encodeVarint(1))
  let cell
  if (overflowCount === 0) {
    cell = Buffer.concat([lengthBytes, rowidBytes, payload])
  } else {
    const pointer = Buffer.alloc(4)
    pointer.writeUInt32BE(3)
    cell = Buffer.concat([lengthBytes, rowidBytes, payload.subarray(0, localLength), pointer])
    let rest = payload.subarray(localLength)
    for (let i = 0; i < overflowCount; i++) {
      const page = pages[2 + i]
      const next = i + 1 < overflowCount ? 3 + i + 1 : 0
      page.writeUInt32BE(next, 0)
      const take = Math.min(rest.length, usable - 4)
      rest.copy(page, 4, 0, take)
      rest = rest.subarray(take)
    }
  }
  placeLeafCell(pages[1], 0, cell)
  return Buffer.concat(pages, pageSize * totalPages)
}

test('reads a PCB document from an .eprj SQLite database', () => {
  const sqlite = buildSqlite(PRO_DOC)
  const parsed = parseEasyEdaEprj(sqlite)
  assert.equal(parsed.pads.length, 2)
  assert.equal(parsed.tracks.length, 1)
  assert.equal(parsed.pads[0].pad_id, 'pad-0')
  assert.ok(Math.abs(parsed.pads[0].x_mm - 2.54) < 1e-9)
  assert.ok(Math.abs(parsed.pads[0].y_mm - -1.27) < 1e-9)
  assert.equal(parsed.pads[0].layer, 'top')
})

test('follows SQLite overflow pages for large documents', () => {
  const large = `${PRO_DOC}\n${'// filler line to force overflow\n'.repeat(250)}`
  assert.ok(Buffer.byteLength(large) > 6000)
  const parsed = parseEasyEdaEprj(buildSqlite(large))
  assert.equal(parsed.pads.length, 2)
})

test('rejects databases without a PCB document', () => {
  const sqlite = buildSqlite('CREATE TABLE files(data TEXT);')
  assert.throws(() => parseEasyEdaEprj(sqlite), e => e.code === 'PCB_NO_PADS')
})

test('rejects non-SQLite input', () => {
  assert.throws(() => parseEasyEdaEprj(Buffer.from('not a database')), e => e.code === 'PCB_INVALID')
})
