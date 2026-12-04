import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateRawSync } from 'node:zlib'
import { parseEasyEdaPcb, parseEasyEdaEpro, MAX_PCB_PADS } from '../pcb.js'

const STD_SOURCE = JSON.stringify({
  head: '3~1.11.3~',
  canvas: 'CA~2400~2400~#000000~yes~#FFFFFF~10~1200~1200~line~5~mil~9~45~visible~0.5~100~50',
  shape: [
    'PAD~ELLIPSE~200~100~6~6~1~~1~1.8~~0~gge1',
    'TRACK~1~1~~200 100 220 120~gge9',
    'TRACK~1~3~~200 100 220 120~gge10',
    'RECT~100~50~300~200~10~gge11',
    'LIB~300~200~package`R1`value`1k~~~gge2~1#@$TEXT~P~310~190~0.7~0~~3~~4.5~R1~M310,190~~gge3#@$PAD~ELLIPSE~300~200~5~5~11~~1~1.6~~0~gge4#@$PAD~ELLIPSE~320~200~5~5~11~~2~1.6~~0~gge5',
  ],
})

const PRO_SOURCE = [
  '["HEAD", { "originX":100, "originY":50, "unit":"mm" }]',
  '["LAYER", 1, "TOP", "Top Layer", 1]',
  '["LAYER", 2, "BOTTOM", "Bottom Layer", 1]',
  '["LAYER", 3, "TOP_SILK", "Top Silkscreen Layer", 1]',
  '["LAYER", 11, "OUTLINE", "Board Outline Layer", 1]',
  '["LAYER", 12, "MULTI", "Multi-Layer", 1]',
  '["PAD", "pad1", 0, "GND", 1, "1", 200, 100, 0, ["ROUND", 0, 0], ["RECT", 1, 1]]',
  '["PAD", "pad2", 0, "VCC", 2, "2", 300, 150, 0, ["ROUND", 0, 0], ["RECT", 1, 1]]',
  '["LINE", "l1", 0, "GND", 1, 200, 100, 300, 150, 0.2]',
  '["LINE", "s1", 0, "", 3, 200, 100, 220, 120, 0.15]',
  '["LINE", "o1", 0, "", 11, 100, 50, 400, 50, 0.1]',
].join('\n')

const V3_SOURCE = [
  '{ "type": "DOCHEAD", "id": "d1", "ticket": 1 }||{ "docType": "PCB", "uuid": "u", "client": "c" }|',
  '{ "type": "CANVAS", "id": "c1", "ticket": 1 }||{ "originX": 100, "originY": 50, "unit": "mm" }|',
  '{ "type": "LAYER", "id": 1, "ticket": 1 }||{ "layerType": "TOP", "layerName": "Top Layer" }|',
  '{ "type": "LAYER", "id": 2, "ticket": 1 }||{ "layerType": "BOTTOM", "layerName": "Bottom Layer" }|',
  '{ "type": "LAYER", "id": 3, "ticket": 1 }||{ "layerType": "TOP_SILK", "layerName": "Top Silkscreen" }|',
  '{ "type": "LAYER", "id": 11, "ticket": 1 }||{ "layerType": "OUTLINE", "layerName": "Board Outline" }|',
  '{ "type": "LAYER", "id": 12, "ticket": 1 }||{ "layerType": "MULTI", "layerName": "Multi-Layer" }|',
  '{ "type": "PAD", "id": "p1", "ticket": 1 }||{ "layerId": 1, "num": "1", "centerX": 200, "centerY": 100, "padAngle": 0, "defaultPad": ["ROUND", 10, 10] }|',
  '{ "type": "PAD", "id": "p2", "ticket": 1 }||{ "layerId": 2, "num": "2", "centerX": 300, "centerY": 150, "padAngle": 0, "defaultPad": ["RECT", 10, 6, 1] }|',
  '{ "type": "LINE", "id": "l1", "ticket": 1 }||{ "layerId": 1, "startX": 200, "startY": 100, "endX": 300, "endY": 150, "width": 5 }|',
  '{ "type": "LINE", "id": "s1", "ticket": 1 }||{ "layerId": 3, "startX": 200, "startY": 100, "endX": 220, "endY": 120, "width": 2 }|',
  '{ "type": "LINE", "id": "o1", "ticket": 1 }||{ "layerId": 11, "startX": 100, "startY": 50, "endX": 400, "endY": 50, "width": 1 }|',
  '{ "type": "VIA", "id": "v1", "ticket": 1 }||{ "centerX": 250, "centerY": 125, "holeDiameter": 4, "viaDiameter": 8 }|',
].join('\n')

function buildZip(files) {
  const chunks = []
  const central = []
  let offset = 0
  for (const file of files) {
    const raw = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data, 'utf8')
    const method = file.deflate ? 8 : 0
    const compressed = file.deflate ? deflateRawSync(raw) : raw
    const nameBuf = Buffer.from(file.name, 'utf8')

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0, 6)
    local.writeUInt16LE(method, 8)
    local.writeUInt32LE(0, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)
    chunks.push(local, nameBuf, compressed)

    const cen = Buffer.alloc(46)
    cen.writeUInt32LE(0x02014b50, 0)
    cen.writeUInt16LE(20, 4)
    cen.writeUInt16LE(20, 6)
    cen.writeUInt16LE(0, 8)
    cen.writeUInt16LE(method, 10)
    cen.writeUInt32LE(0, 16)
    cen.writeUInt32LE(compressed.length, 20)
    cen.writeUInt32LE(raw.length, 24)
    cen.writeUInt16LE(nameBuf.length, 28)
    cen.writeUInt16LE(0, 30)
    cen.writeUInt16LE(0, 32)
    cen.writeUInt32LE(0, 38)
    cen.writeUInt32LE(offset, 42)
    central.push(cen, nameBuf)
    offset += 30 + nameBuf.length + compressed.length
  }
  const centralData = Buffer.concat(central)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(files.length, 8)
  eocd.writeUInt16LE(files.length, 10)
  eocd.writeUInt32LE(centralData.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...chunks, centralData, eocd])
}

test('parses Standard pads and tracks with origin and Y-up millimetres', () => {
  const { pads, tracks, silk, outline, skipped } = parseEasyEdaPcb(STD_SOURCE)
  assert.equal(pads.length, 3)
  assert.equal(skipped, 1)
  assert.equal(pads[0].pad_id, 'pad-0')
  assert.ok(Math.abs(pads[0].x_mm - 25.4) < 1e-9)
  assert.ok(Math.abs(pads[0].y_mm - -12.7) < 1e-9)
  assert.equal(pads[0].number, '1')
  assert.equal(pads[0].layer, 'top')
  assert.equal(pads[0].ref, '')
  assert.equal(pads[0].shape, 'ellipse')
  assert.ok(Math.abs(pads[0].width_mm - 6 * 0.254) < 1e-9)
  assert.equal(pads[1].ref, 'R1')
  assert.equal(tracks.length, 1)
  assert.ok(Math.abs(tracks[0].x1_mm - 25.4) < 1e-9)
  assert.ok(Math.abs(tracks[0].x2_mm - 30.48) < 1e-9)
  assert.equal(tracks[0].layer, 'top')
  assert.ok(Math.abs(tracks[0].width_mm - 0.254) < 1e-9)
  assert.equal(silk.length, 1)
  assert.equal(outline.length, 4)
})

test('uses raw canvas origin for Standard when the file omits origin fields', () => {
  const source = JSON.stringify({
    head: '3~1.11.3~',
    canvas: 'CA~2400~2400~#000000~yes~#FFFFFF~10~1200~1200~line~5~mil~9~45~visible~0.5',
    shape: ['PAD~ELLIPSE~230.24~170~5.59~5.59~11~V1~1~1.63~~180~gge27'],
  })
  const { pads } = parseEasyEdaPcb(source)
  assert.ok(Math.abs(pads[0].x_mm - 230.24 * 0.254) < 1e-9)
  assert.ok(Math.abs(pads[0].y_mm - -170 * 0.254) < 1e-9)
})

test('parses Pro pads and line segments in mils with Y flip', () => {
  const { pads, tracks, silk, outline } = parseEasyEdaPcb(PRO_SOURCE)
  assert.equal(pads.length, 2)
  assert.equal(pads[0].pad_id, 'pad-0')
  assert.ok(Math.abs(pads[0].x_mm - 2.54) < 1e-9)
  assert.ok(Math.abs(pads[0].y_mm - -1.27) < 1e-9)
  assert.equal(pads[0].number, '1')
  assert.equal(pads[0].layer, 'top')
  assert.equal(pads[0].shape, 'rect')
  assert.ok(Math.abs(pads[0].width_mm - 1 * 0.0254) < 1e-9)
  assert.equal(pads[1].layer, 'bottom')
  assert.equal(tracks.length, 1)
  assert.ok(Math.abs(tracks[0].x1_mm - 2.54) < 1e-9)
  assert.ok(Math.abs(tracks[0].x2_mm - 5.08) < 1e-9)
  assert.equal(tracks[0].layer, 'top')
  assert.ok(Math.abs(tracks[0].width_mm - 0.2 * 0.0254) < 1e-9)
  assert.equal(silk.length, 1)
  assert.equal(outline.length, 1)
})

test('parses Pro V3 block-format pads, tracks, silk, outline and vias', () => {
  const { pads, tracks, silk, outline, vias } = parseEasyEdaPcb(V3_SOURCE)
  assert.equal(pads.length, 2)
  assert.equal(pads[0].pad_id, 'pad-0')
  assert.ok(Math.abs(pads[0].x_mm - 2.54) < 1e-9)
  assert.ok(Math.abs(pads[0].y_mm - -1.27) < 1e-9)
  assert.equal(pads[0].layer, 'top')
  assert.equal(pads[0].shape, 'ellipse')
  assert.ok(Math.abs(pads[0].width_mm - 10 * 0.0254) < 1e-9)
  assert.equal(pads[1].layer, 'bottom')
  assert.equal(pads[1].shape, 'rect')
  assert.equal(tracks.length, 1)
  assert.ok(Math.abs(tracks[0].width_mm - 5 * 0.0254) < 1e-9)
  assert.equal(silk.length, 1)
  assert.equal(outline.length, 1)
  assert.equal(vias.length, 1)
  assert.ok(Math.abs(vias[0].diameter_mm - 8 * 0.0254) < 1e-9)
})

test('parses an .epro archive and selects the manifest board PCB', () => {
  const zip = buildZip([
    { name: 'project.json', data: JSON.stringify({
      boards: { b1: { schematic: 's1', pcb: 'pcb-uuid' } },
      pcbs: { 'pcb-uuid': { title: 'MyBoard' } },
    }) },
    { name: 'pcb-uuid.epcb', data: PRO_SOURCE, deflate: true },
    { name: 'other.epcb', data: 'not valid json lines', deflate: true },
  ])
  const parsed = parseEasyEdaEpro(zip)
  assert.equal(parsed.pads.length, 2)
  assert.equal(parsed.tracks.length, 1)
  assert.equal(parsed.boardTitle, 'MyBoard')
  assert.equal(parsed.document, 'pcb-uuid.epcb')
})

test('rejects archives without a PCB document', () => {
  const zip = buildZip([{ name: 'project.json', data: '{}' }])
  assert.throws(() => parseEasyEdaEpro(zip), e => e.code === 'PCB_NO_PADS')
})

test('rejects non-PCB documents and invalid JSON', () => {
  assert.throws(() => parseEasyEdaPcb('{'), e => e.code === 'PCB_BAD_FORMAT')
  assert.throws(() => parseEasyEdaPcb(JSON.stringify({ head: '4~1.7.5~', shape: [] })), e => e.code === 'PCB_UNSUPPORTED')
})

test('reports empty layouts and refuses oversized pad counts', () => {
  assert.throws(() => parseEasyEdaPcb(JSON.stringify({ head: '3~1~', shape: ['TRACK~1~1~~0 0 1 1~gge1'] })), e => e.code === 'PCB_NO_PADS')
  const many = { head: '3~1~', shape: [] }
  for (let i = 0; i <= MAX_PCB_PADS; i++) many.shape.push(`PAD~ELLIPSE~${i}~0~1~1~1~~1~0.5~~0~gge${i}`)
  assert.throws(() => parseEasyEdaPcb(JSON.stringify(many)), e => e.code === 'PCB_TOO_LARGE')
})
