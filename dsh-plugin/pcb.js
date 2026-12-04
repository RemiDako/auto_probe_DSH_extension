/**
 * EasyEDA (立创EDA) PCB pad parser — Standard and Professional editions.
 *
 * Standard (标准版): a single JSON object whose `head` is a tilde-delimited
 * string and whose `shape` is an array of tilde-delimited shape strings.
 * Coordinates are in 10-mil units (1 unit = 0.254 mm), Y grows downward.
 * See https://docs.easyeda.com/en/DocumentFormat/3-EasyEDA-PCB-File-Format/
 *
 * Professional (专业版): the PCB document (`.epcb`) is JSON Lines. Each
 * non-empty line is either a JSON array (graphic elements such as PAD) or a
 * `{ "type": … }||{ … }|` block (document header / canvas / layer config).
 * Coordinates are in mils (1 unit = 0.0254 mm), Y grows downward, and the
 * canvas carries originX/originY. Reference:
 * https://dev-docs.kicad.org/en/import-formats/easyeda/ (EasyEDA Pro section).
 *
 * Both parsers emit the same shape:
 *   { pads: [{ pad_id, x_mm, y_mm, number, layer, ref }], skipped: number }
 *
 * Coordinates are millimetres in a right-handed frame (+Y up) relative to the
 * document origin; they are layout coordinates, not a calibrated machine
 * position.
 */

import {
  MAX_ZIP_ENTRY_BYTES,
  MAX_ZIP_TOTAL_BYTES,
  isZipBuffer,
  listZipEntries,
  readZipEntry,
} from './zip.js'
import { isSqliteBuffer, readTableRows } from './sqlite.js'
import { inflateRawSync } from 'node:zlib'

export const MAX_PCB_BYTES = 64 * 1024 * 1024
export const MAX_PCB_PADS = 10000
export const MAX_PCB_TRACKS = 50000

const MM_PER_UNIT_STD = 0.254       // Standard: 10 mil per unit
const MM_PER_UNIT_PRO = 0.0254      // Professional: 1 mil per unit
const MAX_MM = 10000
const MAX_LABEL = 64

const STD_LAYER_NAMES = { 1: 'top', 2: 'bottom', 11: 'multi-layer' }
const PRO_LAYER_NAMES = { 1: 'top', 2: 'bottom', 12: 'multi-layer' }

function fail(code, message) {
  const error = new Error(message)
  error.code = code
  throw error
}

function label(value) {
  if (typeof value !== 'string') return ''
  return value.slice(0, MAX_LABEL)
}

function layerName(id, table) {
  return table[id] ?? (typeof id === 'string' ? id.slice(0, MAX_LABEL) : typeof id === 'number' ? `layer-${id}` : '')
}

// ---- Standard edition -----------------------------------------------------

function stdCommandOf(entry) {
  const index = entry.indexOf('~')
  return index < 0 ? entry : entry.slice(0, index)
}

function stdCanvasOrigin(canvas) {
  if (typeof canvas !== 'string') return { ox: 0, oy: 0 }
  const parts = canvas.split('~')
  const ox = parts.length > 16 && parts[16] !== '' ? Number(parts[16]) : 0
  const oy = parts.length > 17 && parts[17] !== '' ? Number(parts[17]) : 0
  return { ox: Number.isFinite(ox) ? ox : 0, oy: Number.isFinite(oy) ? oy : 0 }
}

const STD_PAD_SHAPES = { ELLIPSE: 'ellipse', RECT: 'rect', OVAL: 'oval', POLYGON: 'polygon' }
const PRO_PAD_SHAPES = { RECT: 'rect', ELLIPSE: 'ellipse', OVAL: 'oval', ROUND: 'ellipse', NGON: 'ellipse', POLY: 'polygon', POLYGON: 'polygon' }

function stdPad(parts, ref, origin, sequence) {
  const cx = Number(parts[2])
  const cy = Number(parts[3])
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null
  const x_mm = (cx - origin.ox) * MM_PER_UNIT_STD
  const y_mm = (origin.oy - cy) * MM_PER_UNIT_STD
  if (!Number.isFinite(x_mm) || !Number.isFinite(y_mm) || Math.abs(x_mm) > MAX_MM || Math.abs(y_mm) > MAX_MM) {
    return null
  }
  const width = Number(parts[4])
  const height = Number(parts[5])
  const rotation = Number(parts[11])
  return {
    pad_id: `pad-${sequence.i++}`,
    x_mm,
    y_mm,
    number: label(parts[8]),
    layer: layerName(parts[6], STD_LAYER_NAMES),
    ref: label(ref),
    shape: STD_PAD_SHAPES[(parts[1] || '').toUpperCase()] ?? 'ellipse',
    width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_STD : 0,
    height_mm: Number.isFinite(height) ? height * MM_PER_UNIT_STD : 0,
    rotation: Number.isFinite(rotation) ? rotation : 0,
  }
}

function stdPointToMm(x, y, origin) {
  const x_mm = (x - origin.ox) * MM_PER_UNIT_STD
  const y_mm = (origin.oy - y) * MM_PER_UNIT_STD
  if (!Number.isFinite(x_mm) || !Number.isFinite(y_mm) || Math.abs(x_mm) > MAX_MM || Math.abs(y_mm) > MAX_MM) {
    return null
  }
  return { x_mm, y_mm }
}

function stdTrack(parts, origin, tracks) {
  // TRACK~width~layer~net~x1 y1 x2 y2 …~ggeN
  const layer = layerName(parts[2], STD_LAYER_NAMES)
  const width = Number(parts[1])
  const width_mm = Number.isFinite(width) ? width * MM_PER_UNIT_STD : 0
  const tokens = (parts[4] ?? '').split(/\s+/).filter(Boolean)
  if (tokens.length < 4) return 0
  const numbers = []
  for (const token of tokens) {
    const value = Number(token)
    if (!Number.isFinite(value)) return 0
    numbers.push(value)
  }
  if (numbers.length % 2 !== 0) return 0
  let added = 0
  for (let i = 0; i + 3 < numbers.length; i += 2) {
    if (tracks.length >= MAX_PCB_TRACKS) break
    const start = stdPointToMm(numbers[i], numbers[i + 1], origin)
    const end = stdPointToMm(numbers[i + 2], numbers[i + 3], origin)
    if (!start || !end) continue
    tracks.push({ x1_mm: start.x_mm, y1_mm: start.y_mm, x2_mm: end.x_mm, y2_mm: end.y_mm, layer, width_mm })
    added++
  }
  return added
}

function stdVia(parts, origin, vias) {
  // VIA~cx~cy~diameter~~holeRadius~id
  const point = stdPointToMm(Number(parts[1]), Number(parts[2]), origin)
  if (!point || vias.length >= MAX_PCB_TRACKS) return
  const diameter = Number(parts[3])
  const drill = Number(parts[5])
  vias.push({
    x_mm: point.x_mm,
    y_mm: point.y_mm,
    diameter_mm: Number.isFinite(diameter) ? diameter * MM_PER_UNIT_STD : 0,
    drill_mm: Number.isFinite(drill) ? drill * MM_PER_UNIT_STD : 0,
  })
}

function stdHole(parts, origin, holes) {
  // HOLE~cx~cy~diameter~id
  const point = stdPointToMm(Number(parts[1]), Number(parts[2]), origin)
  if (!point || holes.length >= MAX_PCB_TRACKS) return
  const diameter = Number(parts[3])
  holes.push({
    x_mm: point.x_mm,
    y_mm: point.y_mm,
    diameter_mm: Number.isFinite(diameter) ? diameter * MM_PER_UNIT_STD : 0,
  })
}

const STD_SILK_LAYERS = new Set(['3', '4'])
const STD_COPPER_LAYERS = new Set(['1', '2', '11', '21', '22', '23', '24'])

function stdRole(layerId) {
  const id = String(layerId ?? '')
  if (id === '10') return 'outline'
  if (STD_SILK_LAYERS.has(id)) return 'silk'
  if (STD_COPPER_LAYERS.has(id)) return 'copper'
  return ''
}

function stdShapeSegments(parts, command, origin) {
  const segments = []
  if (command === 'TRACK' || command === 'SOLIDREGION' || command === 'COPPERAREA') {
    const index = command === 'TRACK' ? 4 : command === 'SOLIDREGION' ? 3 : 4
    const numbers = (parts[index] ?? '').split(/\s+/).filter(Boolean).map(Number)
    if (numbers.length < 4 || numbers.some(value => !Number.isFinite(value)) || numbers.length % 2 !== 0) return segments
    for (let i = 0; i + 3 < numbers.length; i += 2) {
      const a = stdPointToMm(numbers[i], numbers[i + 1], origin)
      const b = stdPointToMm(numbers[i + 2], numbers[i + 3], origin)
      if (a && b) segments.push({ x1_mm: a.x_mm, y1_mm: a.y_mm, x2_mm: b.x_mm, y2_mm: b.y_mm })
    }
    return segments
  }
  if (command === 'RECT') {
    const x = Number(parts[1])
    const y = Number(parts[2])
    const width = Number(parts[3])
    const height = Number(parts[4])
    if (![x, y, width, height].every(Number.isFinite)) return segments
    const corners = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]]
    const points = corners.map(([cx, cy]) => stdPointToMm(cx, cy, origin))
    if (points.some(point => !point)) return segments
    for (let i = 0; i < 4; i++) {
      const a = points[i]
      const b = points[(i + 1) % 4]
      segments.push({ x1_mm: a.x_mm, y1_mm: a.y_mm, x2_mm: b.x_mm, y2_mm: b.y_mm })
    }
    return segments
  }
  if (command === 'CIRCLE') {
    const cx = Number(parts[1])
    const cy = Number(parts[2])
    const r = Number(parts[3])
    if (![cx, cy, r].every(Number.isFinite) || r <= 0) return segments
    const points = []
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2
      const point = stdPointToMm(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, origin)
      if (!point) return segments
      points.push(point)
    }
    for (let i = 0; i < 16; i++) {
      const a = points[i]
      const b = points[(i + 1) % 16]
      segments.push({ x1_mm: a.x_mm, y1_mm: a.y_mm, x2_mm: b.x_mm, y2_mm: b.y_mm })
    }
    return segments
  }
  return segments
}

function stdShapePolygon(parts, command, origin) {
  const index = command === 'SOLIDREGION' ? 3 : 4
  const numbers = (parts[index] ?? '').split(/\s+/).filter(Boolean).map(Number)
  if (numbers.length < 6 || numbers.some(value => !Number.isFinite(value)) || numbers.length % 2 !== 0) return null
  const points = []
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    const point = stdPointToMm(numbers[i], numbers[i + 1], origin)
    if (!point) return null
    points.push([point.x_mm, point.y_mm])
  }
  return points.length >= 3 ? points : null
}

function stdLib(entry, origin, sequence, pads, tracks, vias, holes, silk, outline, pours) {
  const children = entry.split('#@$')
  const header = children[0].split('~')
  if (header[0] !== 'LIB') return children.length - 1

  let ref = ''
  for (let i = 1; i < children.length; i++) {
    const parts = children[i].split('~')
    if (parts[0] === 'TEXT' && parts[1] === 'P') {
      ref = parts[10] ?? ''
      break
    }
  }

  let skipped = 0
  for (let i = 1; i < children.length; i++) {
    const parts = children[i].split('~')
    const command = parts[0]
    if (command === 'PAD') {
      const pad = stdPad(parts, ref, origin, sequence)
      if (pad) pads.push(pad)
      else skipped++
    } else if (command === 'TRACK') {
      if (stdRole(parts[2]) === 'copper') stdTrack(parts, origin, tracks)
      else stdCollectGraphic(parts, command, origin, silk, outline, pours)
    } else if (command === 'VIA') {
      stdVia(parts, origin, vias)
    } else if (command === 'HOLE') {
      stdHole(parts, origin, holes)
    } else if (['RECT', 'CIRCLE', 'SOLIDREGION', 'COPPERAREA', 'ARC'].includes(command)) {
      stdCollectGraphic(parts, command, origin, silk, outline, pours)
    } else {
      skipped++
    }
  }
  return skipped
}

function stdCollectGraphic(parts, command, origin, silk, outline, pours) {
  const layerIndex = command === 'TRACK' ? 2 : command === 'RECT' || command === 'CIRCLE' ? 5 :
    command === 'SOLIDREGION' ? 1 : command === 'COPPERAREA' ? 2 : 2
  const role = stdRole(parts[layerIndex])
  if (role === 'outline') {
    const segments = stdShapeSegments(parts, command, origin)
    if (segments.length) outline.push(...segments)
    return
  }
  if (role === 'silk') {
    const segments = stdShapeSegments(parts, command, origin)
    if (segments.length) silk.push(...segments)
    return
  }
  if (role === 'copper' && (command === 'SOLIDREGION' || command === 'COPPERAREA')) {
    const points = stdShapePolygon(parts, command, origin)
    if (points) pours.push({ layer: layerName(parts[layerIndex], STD_LAYER_NAMES), points })
  }
}

function parseEasyEdaStdPcb(sourceText) {
  let doc
  try {
    doc = JSON.parse(sourceText)
  } catch {
    fail('PCB_BAD_FORMAT', 'PCB file is not valid JSON')
  }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) fail('PCB_BAD_FORMAT', 'PCB root must be an object')

  const docType = typeof doc.head === 'string' ? doc.head.split('~')[0] : ''
  if (docType !== '3') fail('PCB_UNSUPPORTED', 'Only EasyEDA Standard PCB documents are supported')

  const shape = doc.shape
  const entries = Array.isArray(shape)
    ? shape
    : typeof shape === 'string'
      ? [shape]
      : fail('PCB_BAD_FORMAT', 'PCB has no shape array')

  const origin = stdCanvasOrigin(doc.canvas)
  const pads = []
  const tracks = []
  const vias = []
  const holes = []
  const silk = []
  const outline = []
  const pours = []
  const sequence = { i: 0 }
  let skipped = 0

  for (const entry of entries) {
    if (typeof entry !== 'string') {
      skipped++
      continue
    }
    const command = stdCommandOf(entry)
    if (command === 'PAD') {
      const pad = stdPad(entry.split('~'), '', origin, sequence)
      if (pad) pads.push(pad)
      else skipped++
    } else if (command === 'LIB') {
      skipped += stdLib(entry, origin, sequence, pads, tracks, vias, holes, silk, outline, pours)
    } else if (command === 'TRACK') {
      const parts = entry.split('~')
      if (stdRole(parts[2]) === 'copper') stdTrack(parts, origin, tracks)
      else stdCollectGraphic(parts, command, origin, silk, outline, pours)
    } else if (command === 'VIA') {
      stdVia(entry.split('~'), origin, vias)
    } else if (command === 'HOLE') {
      stdHole(entry.split('~'), origin, holes)
    } else if (['RECT', 'CIRCLE', 'SOLIDREGION', 'COPPERAREA', 'ARC'].includes(command)) {
      stdCollectGraphic(entry.split('~'), command, origin, silk, outline, pours)
    } else {
      skipped++
    }
    if (pads.length > MAX_PCB_PADS) fail('PCB_TOO_LARGE', 'PCB contains too many pads')
  }

  if (pads.length === 0) fail('PCB_NO_PADS', 'No supported pads were found')
  return { pads, tracks, vias, holes, silk, outline, pours, skipped }
}

// ---- Professional edition -------------------------------------------------

/**
 * Parse one JSON Lines entry. Returns `[type, payload]` for both the JSON
 * array form (`["PAD", …]`) and the block form (`{ "type": "CANVAS" }||{…}|`).
 */
function proLine(line) {
  const text = line.trim()
  if (!text) return null
  if (text.startsWith('[')) {
    try {
      const arr = JSON.parse(text)
      return Array.isArray(arr) && typeof arr[0] === 'string' ? arr : null
    } catch {
      return null
    }
  }
  if (text.startsWith('{')) {
    const split = text.indexOf('||')
    if (split > 0) {
      try {
        const header = JSON.parse(text.slice(0, split))
        const body = text.slice(split + 2).replace(/\|$/, '')
        return [header.type, body ? JSON.parse(body) : {}]
      } catch {
        return null
      }
    }
    try {
      const obj = JSON.parse(text)
      return typeof obj?.type === 'string' ? [obj.type, obj] : null
    } catch {
      return null
    }
  }
  return null
}

function proOrigin(entry) {
  const payload = entry[1]
  if (!payload || typeof payload !== 'object') return null
  const ox = Number(payload.originX)
  const oy = Number(payload.originY)
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) return null
  return { ox, oy }
}

function isProV3(sourceText) {
  for (const line of sourceText.split(/\r?\n/)) {
    const text = line.trim()
    if (!text) continue
    return text.startsWith('{') && text.includes('||')
  }
  return false
}

function parseEasyEdaProV3Pcb(sourceText) {
  if (sourceText.length > MAX_PCB_BYTES) fail('PCB_TOO_LARGE', 'PCB file exceeds the size limit')

  const lines = sourceText.split(/\r?\n/)
  let origin = { ox: 0, oy: 0 }
  let sawPro = false
  let parsedAny = false
  const pads = []
  const tracks = []
  const vias = []
  const holes = []
  const silk = []
  const outline = []
  const pours = []
  const layerTypes = new Map()
  const typeCounts = {}
  const sequence = { i: 0 }
  let skipped = 0

  function roleOf(layerId) {
    const type = layerTypes.get(String(layerId ?? ''))
    if (!type) return ''
    if (type === 'OUTLINE') return 'outline'
    if (type.includes('SILK')) return 'silk'
    if (type === 'TOP' || type === 'BOTTOM' || type === 'SIGNAL' || type === 'PLANE') return 'copper'
    return ''
  }

  function toMm(x, y) {
    const x_mm = (x - origin.ox) * MM_PER_UNIT_PRO
    const y_mm = (origin.oy - y) * MM_PER_UNIT_PRO
    if (!Number.isFinite(x_mm) || !Number.isFinite(y_mm) || Math.abs(x_mm) > MAX_MM || Math.abs(y_mm) > MAX_MM) return null
    return { x_mm, y_mm }
  }

  function polygonPoints(poly) {
    if (!Array.isArray(poly)) return []
    const head = poly[0]
    if (head === 'R') {
      const x = Number(poly[1])
      const y = Number(poly[2])
      const w = Number(poly[3])
      const h = Number(poly[4])
      if (![x, y, w, h].every(Number.isFinite)) return []
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
        .map(([cx, cy]) => toMm(cx, cy)).filter(Boolean)
    }
    if (head === 'CIRCLE') {
      const cx = Number(poly[1])
      const cy = Number(poly[2])
      const r = Number(poly[3])
      if (![cx, cy, r].every(Number.isFinite) || r <= 0) return []
      const points = []
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2
        const point = toMm(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
        if (!point) return []
        points.push(point)
      }
      return points
    }
    const numbers = poly.filter(value => typeof value === 'number' && Number.isFinite(value))
    const points = []
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      const point = toMm(numbers[i], numbers[i + 1])
      if (point) points.push(point)
    }
    return points
  }

  function polygonsOf(path) {
    if (!Array.isArray(path) || path.length === 0) return []
    if (typeof path[0] === 'number' || typeof path[0] === 'string') {
      if (path.some(value => value === 'ARC')) return []
      const single = polygonPoints(path)
      return single.length >= 3 ? [single] : []
    }
    const result = []
    for (const item of path) {
      if (Array.isArray(item)) {
        if (item.some(value => value === 'ARC')) continue
        const single = polygonPoints(item)
        if (single.length >= 3) result.push(single)
      }
    }
    return result
  }

  function segmentsOf(points) {
    const segments = []
    for (let i = 0; i + 1 < points.length; i++) {
      segments.push({ x1_mm: points[i].x_mm, y1_mm: points[i].y_mm, x2_mm: points[i + 1].x_mm, y2_mm: points[i + 1].y_mm })
    }
    return segments
  }

  for (const rawLine of lines) {
    const text = rawLine.trim()
    if (!text || !text.startsWith('{')) continue
    const split = text.indexOf('||')
    if (split <= 0) continue
    let header
    let payload
    try {
      header = JSON.parse(text.slice(0, split))
      const body = text.slice(split + 2).replace(/\|$/, '')
      payload = body ? JSON.parse(body) : {}
    } catch {
      continue
    }
    if (!header || typeof header.type !== 'string') continue
    parsedAny = true
    const type = header.type
    typeCounts[type] = (typeCounts[type] || 0) + 1

    if (type === 'DOCHEAD' || type === 'CANVAS' || type === 'HEAD') {
      sawPro = true
      if (payload && typeof payload === 'object') {
        const ox = Number(payload.originX)
        const oy = Number(payload.originY)
        if (Number.isFinite(ox) && Number.isFinite(oy)) origin = { ox, oy }
      }
      continue
    }
    if (type === 'LAYER') {
      sawPro = true
      const id = header.id !== undefined ? header.id : payload.id
      if (id !== undefined) layerTypes.set(String(id), String(payload.layerType ?? payload.layerName ?? '').toUpperCase())
      continue
    }
    if (type === 'PAD') {
      sawPro = true
      const point = toMm(Number(payload.centerX), Number(payload.centerY))
      if (!point) {
        skipped++
        continue
      }
      const shapeList = Array.isArray(payload.defaultPad) ? payload.defaultPad : []
      const shapeName = String(shapeList[0] ?? '').toUpperCase()
      const width = Number(shapeList[1])
      const height = Number(shapeList[2])
      const orientation = Number(payload.padAngle)
      pads.push({
        pad_id: `pad-${sequence.i++}`,
        x_mm: point.x_mm,
        y_mm: point.y_mm,
        number: label(payload.num),
        layer: layerName(payload.layerId, PRO_LAYER_NAMES),
        ref: '',
        shape: PRO_PAD_SHAPES[shapeName] ?? 'ellipse',
        width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0,
        height_mm: Number.isFinite(height) ? height * MM_PER_UNIT_PRO : 0,
        rotation: Number.isFinite(orientation) ? orientation : 0,
      })
      if (pads.length > MAX_PCB_PADS) fail('PCB_TOO_LARGE', 'PCB contains too many pads')
      continue
    }
    if (type === 'LINE' || type === 'ARC') {
      sawPro = true
      const start = toMm(Number(payload.startX), Number(payload.startY))
      const end = toMm(Number(payload.endX), Number(payload.endY))
      if (!start || !end) {
        skipped++
        continue
      }
      const segment = { x1_mm: start.x_mm, y1_mm: start.y_mm, x2_mm: end.x_mm, y2_mm: end.y_mm }
      const role = roleOf(payload.layerId)
      if (role === 'silk') silk.push(segment)
      else if (role === 'outline') outline.push(segment)
      else if (tracks.length < MAX_PCB_TRACKS) {
        const width = Number(payload.width)
        tracks.push({ ...segment, layer: layerName(payload.layerId, PRO_LAYER_NAMES), width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0 })
      }
      continue
    }
    if (type === 'VIA') {
      sawPro = true
      const point = toMm(Number(payload.centerX), Number(payload.centerY))
      if (!point || vias.length >= MAX_PCB_TRACKS) {
        skipped++
        continue
      }
      vias.push({
        x_mm: point.x_mm,
        y_mm: point.y_mm,
        diameter_mm: Number.isFinite(Number(payload.viaDiameter)) ? Number(payload.viaDiameter) * MM_PER_UNIT_PRO : 0,
        drill_mm: Number.isFinite(Number(payload.holeDiameter)) ? Number(payload.holeDiameter) * MM_PER_UNIT_PRO : 0,
      })
      continue
    }
    if (type === 'POLY') {
      sawPro = true
      const polygons = polygonsOf(payload.path)
      const segments = []
      for (const polygon of polygons) segments.push(...segmentsOf(polygon))
      if (!segments.length) {
        skipped++
        continue
      }
      const role = roleOf(payload.layerId)
      if (role === 'silk') silk.push(...segments)
      else if (role === 'outline') outline.push(...segments)
      else if (tracks.length < MAX_PCB_TRACKS) {
        const width = Number(payload.width)
        for (const segment of segments) {
          if (tracks.length >= MAX_PCB_TRACKS) break
          tracks.push({ ...segment, layer: layerName(payload.layerId, PRO_LAYER_NAMES), width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0 })
        }
      }
      continue
    }
    if (type === 'FILL' || type === 'POUR' || type === 'POURED' || type === 'REGION') {
      sawPro = true
      const polygons = polygonsOf(payload.path)
      if (!polygons.length) {
        skipped++
        continue
      }
      const role = roleOf(payload.layerId)
      const pourLayer = layerName(payload.layerId, PRO_LAYER_NAMES)
      for (const polygon of polygons) {
        if (role === 'outline') {
          outline.push(...segmentsOf(polygon))
        } else if (role === 'copper') {
          pours.push({ layer: pourLayer, points: polygon.map(point => [point.x_mm, point.y_mm]) })
        }
      }
      continue
    }
    if (type === 'COMPONENT' || type === 'ATTR' || type === 'PAD_NET' || type === 'STRING' || type === 'TRACK' || type === 'RAIL') {
      sawPro = true
      skipped++
      continue
    }
    skipped++
  }

  if (!parsedAny) fail('PCB_BAD_FORMAT', 'PCB file is not valid JSON Lines')
  if (!sawPro) fail('PCB_UNSUPPORTED', 'Unrecognised PCB file format')
  if (pads.length === 0) fail('PCB_NO_PADS', 'No supported pads were found')
  return { pads, tracks, vias, holes, silk, outline, pours, debug: { types: typeCounts }, skipped }
}

function parseEasyEdaProPcb(sourceText) {
  if (isProV3(sourceText)) return parseEasyEdaProV3Pcb(sourceText)

  if (sourceText.length > MAX_PCB_BYTES) fail('PCB_TOO_LARGE', 'PCB file exceeds the size limit')

  const lines = sourceText.split(/\r?\n/)
  let origin = { ox: 0, oy: 0 }
  let sawPro = false
  let parsedAny = false
  const pads = []
  const tracks = []
  const vias = []
  const holes = []
  const silk = []
  const outline = []
  const pours = []
  const layerTypes = new Map()
  const sequence = { i: 0 }
  let skipped = 0

  function proRole(layerId) {
    const type = layerTypes.get(String(layerId ?? ''))
    if (!type) return ''
    if (type === 'OUTLINE') return 'outline'
    if (type.includes('SILK')) return 'silk'
    if (type === 'TOP' || type === 'BOTTOM' || type === 'SIGNAL' || type === 'PLANE') return 'copper'
    return ''
  }

  function proSegmentMm(sx, sy, ex, ey) {
    const x1 = (sx - origin.ox) * MM_PER_UNIT_PRO
    const y1 = (origin.oy - sy) * MM_PER_UNIT_PRO
    const x2 = (ex - origin.ox) * MM_PER_UNIT_PRO
    const y2 = (origin.oy - ey) * MM_PER_UNIT_PRO
    if (![x1, y1, x2, y2].every(Number.isFinite) || [x1, y1, x2, y2].some(v => Math.abs(v) > MAX_MM)) return null
    return { x1_mm: x1, y1_mm: y1, x2_mm: x2, y2_mm: y2 }
  }

  function proSegment(layer, sx, sy, ex, ey, width) {
    // ["LINE", id, unk, netname, layer, startX, startY, endX, endY, width]
    // ["ARC",  id, unk, netname, layer, startX, startY, endX, endY, angle, width]
    const segment = proSegmentMm(sx, sy, ex, ey)
    if (!segment || tracks.length >= MAX_PCB_TRACKS) return
    const width_mm = Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0
    tracks.push({ ...segment, layer: layerName(layer, PRO_LAYER_NAMES), width_mm })
  }

  function proPolyPoints(polyData) {
    if (!Array.isArray(polyData)) return []
    const numbers = polyData.filter(value => typeof value === 'number' && Number.isFinite(value))
    const points = []
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      const segment = proSegmentMm(numbers[i], numbers[i + 1], numbers[i], numbers[i + 1])
      if (segment) points.push({ x_mm: segment.x1_mm, y_mm: segment.y1_mm })
    }
    return points
  }

  function proPolySegments(points) {
    const segments = []
    for (let i = 0; i + 1 < points.length; i++) {
      segments.push({ x1_mm: points[i].x_mm, y1_mm: points[i].y_mm, x2_mm: points[i + 1].x_mm, y2_mm: points[i + 1].y_mm })
    }
    return segments
  }

  for (const rawLine of lines) {
    const entry = proLine(rawLine)
    if (!entry) continue
    parsedAny = true
    const type = entry[0]

    if (type === 'DOCHEAD' || type === 'CANVAS' || type === 'HEAD') {
      sawPro = true
      const found = proOrigin(entry)
      if (found) origin = found
      continue
    }
    if (type === 'LAYER') {
      sawPro = true
      if (entry[1] && typeof entry[1] === 'object' && !Array.isArray(entry[1])) {
        if (entry[1].id !== undefined) layerTypes.set(String(entry[1].id), String(entry[1].layerType ?? '').toUpperCase())
      } else if (entry[1] !== undefined) {
        layerTypes.set(String(entry[1]), String(entry[2] ?? '').toUpperCase())
      }
      continue
    }
    if (type === 'PAD') {
      sawPro = true
      // ["PAD", id, unk, netname, layer, padNumber, x, y, orientation, holeData, shapeData, …]
      const cx = Number(entry[6])
      const cy = Number(entry[7])
      const number = entry[5]
      const layer = entry[4]
      if (!Number.isFinite(cx) || !Number.isFinite(cy)) {
        skipped++
        continue
      }
      const x_mm = (cx - origin.ox) * MM_PER_UNIT_PRO
      const y_mm = (origin.oy - cy) * MM_PER_UNIT_PRO
      if (!Number.isFinite(x_mm) || !Number.isFinite(y_mm) || Math.abs(x_mm) > MAX_MM || Math.abs(y_mm) > MAX_MM) {
        skipped++
        continue
      }
      const shapeData = Array.isArray(entry[10]) ? entry[10] : []
      const shapeName = String(shapeData[0] ?? '').toUpperCase()
      const width = Number(shapeData[1])
      const height = Number(shapeData[2])
      const orientation = Number(entry[8])
      pads.push({
        pad_id: `pad-${sequence.i++}`,
        x_mm,
        y_mm,
        number: label(number),
        layer: layerName(layer, PRO_LAYER_NAMES),
        ref: '',
        shape: PRO_PAD_SHAPES[shapeName] ?? 'ellipse',
        width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0,
        height_mm: Number.isFinite(height) ? height * MM_PER_UNIT_PRO : 0,
        rotation: Number.isFinite(orientation) ? orientation : 0,
      })
      if (pads.length > MAX_PCB_PADS) fail('PCB_TOO_LARGE', 'PCB contains too many pads')
      continue
    }
    if (type === 'LINE' || type === 'ARC') {
      sawPro = true
      const layer = entry[4]
      const sx = Number(entry[5])
      const sy = Number(entry[6])
      const ex = Number(entry[7])
      const ey = Number(entry[8])
      const width = Number(entry[9])
      if (![sx, sy, ex, ey].every(Number.isFinite)) {
        skipped++
        continue
      }
      const role = proRole(layer)
      if (role === 'silk' || role === 'outline') {
        const segment = proSegmentMm(sx, sy, ex, ey)
        if (segment) (role === 'silk' ? silk : outline).push(segment)
        else skipped++
      } else {
        proSegment(layer, sx, sy, ex, ey, width)
      }
      continue
    }
    if (type === 'POLY') {
      sawPro = true
      const role = proRole(entry[4])
      const points = proPolyPoints(entry[6])
      const segments = proPolySegments(points)
      if (role === 'silk' || role === 'outline') {
        if (segments.length) (role === 'silk' ? silk : outline).push(...segments)
        else skipped++
      } else if (role === 'copper') {
        if (segments.length) {
          for (const segment of segments) {
            if (tracks.length >= MAX_PCB_TRACKS) break
            tracks.push({ ...segment, layer: layerName(entry[4], PRO_LAYER_NAMES), width_mm: Number(entry[5]) * MM_PER_UNIT_PRO || 0 })
          }
        } else skipped++
      } else skipped++
      continue
    }
    if (type === 'VIA') {
      sawPro = true
      // ["VIA", id, unk, netname, unk2, x, y, drill, diameter]
      const x = Number(entry[5])
      const y = Number(entry[6])
      const drill = Number(entry[7])
      const diameter = Number(entry[8])
      if (!Number.isFinite(x) || !Number.isFinite(y) || vias.length >= MAX_PCB_TRACKS) {
        skipped++
        continue
      }
      vias.push({
        x_mm: (x - origin.ox) * MM_PER_UNIT_PRO,
        y_mm: (origin.oy - y) * MM_PER_UNIT_PRO,
        diameter_mm: Number.isFinite(diameter) ? diameter * MM_PER_UNIT_PRO : 0,
        drill_mm: Number.isFinite(drill) ? drill * MM_PER_UNIT_PRO : 0,
      })
      continue
    }
    if (type === 'COMPONENT' || type === 'ATTR' || type === 'PAD_NET' ||
        type === 'FILL' || type === 'POUR' ||
        type === 'POURED' || type === 'REGION' || type === 'STRING' || type === 'TRACK') {
      sawPro = true
      skipped++
      continue
    }
    skipped++
  }

  if (!parsedAny) fail('PCB_BAD_FORMAT', 'PCB file is not valid JSON Lines')
  if (!sawPro) fail('PCB_UNSUPPORTED', 'Unrecognised PCB file format')
  if (pads.length === 0) fail('PCB_NO_PADS', 'No supported pads were found')
  return { pads, tracks, vias, holes, silk, outline, pours, skipped }
}

// ---- EasyEDA Pro project archive (.epro) ----------------------------------

function parseEasyEdaEpro(zipBuffer) {
  if (!isZipBuffer(zipBuffer)) fail('PCB_INVALID', 'Upload is not an EasyEDA Pro project archive')
  const entries = listZipEntries(zipBuffer)
  const budget = { remaining: MAX_ZIP_TOTAL_BYTES }

  const epcbNames = entries
    .filter(entry => /\.epcb$/i.test(entry.name) && entry.uncompressedSize <= MAX_ZIP_ENTRY_BYTES)
    .map(entry => entry.name)
    .sort()
  if (epcbNames.length === 0) fail('PCB_NO_PADS', 'The project archive contains no PCB document')

  let chosen = epcbNames[0]
  let boardTitle = ''

  const manifest = entries.find(entry => /^project\.json$/i.test(entry.name))
  if (manifest) {
    try {
      const project = JSON.parse(readZipEntry(zipBuffer, manifest, budget).toString('utf8'))
      const boards = project && typeof project === 'object' ? (project.boards ?? {}) : {}
      const pcbs = project && typeof project === 'object' ? (project.pcbs ?? {}) : {}
      const firstBoard = Object.values(boards)[0]
      if (firstBoard?.pcb) {
        const pcbUuid = firstBoard.pcb
        if (epcbNames.includes(`${pcbUuid}.epcb`)) chosen = `${pcbUuid}.epcb`
        const meta = pcbs[pcbUuid]
        boardTitle = typeof meta === 'string' ? meta : (meta?.title ?? '')
      }
      if (!boardTitle) {
        for (const [uuid, meta] of Object.entries(pcbs)) {
          const title = typeof meta === 'string' ? meta : meta?.title
          if (!title) continue
          if (epcbNames.includes(`${title}.epcb`)) {
            chosen = `${title}.epcb`
            boardTitle = title
            break
          }
        }
      }
    } catch {
      // Manifest is best-effort; fall back to the first PCB document.
    }
  }

  const entry = entries.find(candidate => candidate.name === chosen)
  const text = readZipEntry(zipBuffer, entry, budget).toString('utf8')
  const parsed = parseEasyEdaProPcb(text)
  if (boardTitle) parsed.boardTitle = boardTitle
  parsed.document = chosen
  return parsed
}

// ---- EasyEDA Pro local project database (.eprj / .eprj2) -------------------

function looksLikePcbDocument(text) {
  if (typeof text !== 'string' || text.length < 200) return false
  if (/"docType"\s*:\s*"PCB"/.test(text)) return true
  if (/DOCHEAD|CANVAS/.test(text) && /"PAD"/.test(text)) return true
  return /\[\s*"PAD"\s*,/.test(text) && /\[\s*"(?:HEAD|CANVAS|LAYER)"\s*,/.test(text)
}

const EPRJ_PAD_SHAPES = { RECT: 'rect', ELLIPSE: 'ellipse', OVAL: 'oval', ROUND: 'ellipse', NGON: 'ellipse', POLY: 'polygon' }

function columnValue(row, name) {
  const index = row.columns.indexOf(name)
  return index >= 0 ? row.values[index] : undefined
}

function firstArrayValue(arr) {
  for (let i = 1; i < arr.length; i++) {
    if (Array.isArray(arr[i]) && arr[i].length > 0) return arr[i]
  }
  return null
}

function parseEprjPcb(pcbText, footprintMap, pourTexts, title) {
  const lines = pcbText.split(/\r?\n/)
  let origin = { ox: 0, oy: 0 }
  const pads = []
  const tracks = []
  const vias = []
  const holes = []
  const silk = []
  const outline = []
  const pours = []
  const layerTypes = new Map()
  const instances = new Map()
  const footprintRefs = new Map()
  const typeCounts = {}
  const sequence = { i: 0 }
  let skipped = 0

  const roleOf = (layerId) => {
    const type = layerTypes.get(String(layerId ?? ''))
    if (!type) return ''
    if (type === 'OUTLINE' || type === 'BOARD_OUTLINE') return 'outline'
    if (type.includes('SILK')) return 'silk'
    if (type === 'TOP' || type === 'BOTTOM' || type === 'SIGNAL' || type === 'PLANE') return 'copper'
    return ''
  }

  const toMm = (x, y) => {
    const x_mm = (x - origin.ox) * MM_PER_UNIT_PRO
    const y_mm = (origin.oy - y) * MM_PER_UNIT_PRO
    if (!Number.isFinite(x_mm) || !Number.isFinite(y_mm) || Math.abs(x_mm) > MAX_MM || Math.abs(y_mm) > MAX_MM) return null
    return { x_mm, y_mm }
  }

  const polygonPoints = (poly) => {
    if (!Array.isArray(poly)) return []
    const head = poly[0]
    if (head === 'R') {
      const x = Number(poly[1])
      const y = Number(poly[2])
      const w = Number(poly[3])
      const h = Number(poly[4])
      if (![x, y, w, h].every(Number.isFinite)) return []
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([cx, cy]) => toMm(cx, cy)).filter(Boolean)
    }
    if (head === 'CIRCLE') {
      const cx = Number(poly[1])
      const cy = Number(poly[2])
      const r = Number(poly[3])
      if (![cx, cy, r].every(Number.isFinite) || r <= 0) return []
      const points = []
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2
        const point = toMm(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
        if (!point) return []
        points.push(point)
      }
      return points
    }
    const numbers = poly.filter(value => typeof value === 'number' && Number.isFinite(value))
    const points = []
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      const point = toMm(numbers[i], numbers[i + 1])
      if (point) points.push(point)
    }
    return points
  }

  const polygonsOf = (path) => {
    if (!Array.isArray(path) || path.length === 0) return []
    if (typeof path[0] === 'number' || typeof path[0] === 'string') {
      if (path.some(value => value === 'ARC')) return []
      const single = polygonPoints(path)
      return single.length >= 3 ? [single] : []
    }
    const result = []
    for (const item of path) {
      if (Array.isArray(item)) {
        if (item.some(value => value === 'ARC')) continue
        const single = polygonPoints(item)
        if (single.length >= 3) result.push(single)
      }
    }
    return result
  }

  const segmentsOf = (points) => {
    const segments = []
    for (let i = 0; i + 1 < points.length; i++) {
      segments.push({ x1_mm: points[i].x_mm, y1_mm: points[i].y_mm, x2_mm: points[i + 1].x_mm, y2_mm: points[i + 1].y_mm })
    }
    return segments
  }

  for (const rawLine of lines) {
    const text = rawLine.trim()
    if (!text || !text.startsWith('[')) continue
    let arr
    try {
      arr = JSON.parse(text)
    } catch {
      continue
    }
    if (!Array.isArray(arr) || arr.length === 0) continue
    const type = arr[0]
    typeCounts[type] = (typeCounts[type] || 0) + 1

    if (type === 'CANVAS') {
      const ox = Number(arr[1])
      const oy = Number(arr[2])
      if (Number.isFinite(ox) && Number.isFinite(oy)) origin = { ox, oy }
      continue
    }
    if (type === 'LAYER') {
      layerTypes.set(String(arr[1]), String(arr[2] ?? '').toUpperCase())
      continue
    }
    if (type === 'LINE' || type === 'ARC') {
      const start = toMm(Number(arr[5]), Number(arr[6]))
      const end = toMm(Number(arr[7]), Number(arr[8]))
      if (!start || !end) {
        skipped++
        continue
      }
      const segment = { x1_mm: start.x_mm, y1_mm: start.y_mm, x2_mm: end.x_mm, y2_mm: end.y_mm }
      const role = roleOf(arr[4])
      if (role === 'silk') silk.push(segment)
      else if (role === 'outline') outline.push(segment)
      else if (tracks.length < MAX_PCB_TRACKS) {
        const width = Number(type === 'ARC' ? arr[10] : arr[9])
        tracks.push({ ...segment, layer: layerName(arr[4], PRO_LAYER_NAMES), width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0 })
      }
      continue
    }
    if (type === 'VIA') {
      const point = toMm(Number(arr[5]), Number(arr[6]))
      if (!point || vias.length >= MAX_PCB_TRACKS) {
        skipped++
        continue
      }
      vias.push({
        x_mm: point.x_mm,
        y_mm: point.y_mm,
        diameter_mm: Number.isFinite(Number(arr[8])) ? Number(arr[8]) * MM_PER_UNIT_PRO : 0,
        drill_mm: Number.isFinite(Number(arr[7])) ? Number(arr[7]) * MM_PER_UNIT_PRO : 0,
      })
      continue
    }
    if (type === 'POLY') {
      const polygons = polygonsOf(firstArrayValue(arr))
      const segments = []
      for (const polygon of polygons) segments.push(...segmentsOf(polygon))
      if (!segments.length) {
        skipped++
        continue
      }
      const role = roleOf(arr[4])
      if (role === 'silk') silk.push(...segments)
      else if (role === 'outline') outline.push(...segments)
      continue
    }
    if (type === 'FILL' || type === 'POUR') {
      const layer = type === 'FILL' ? arr[4] : arr[4]
      const polygons = polygonsOf(firstArrayValue(arr))
      if (!polygons.length) {
        skipped++
        continue
      }
      const role = roleOf(layer)
      if (role === 'outline') {
        for (const polygon of polygons) outline.push(...segmentsOf(polygon))
      } else if (role === 'silk') {
        for (const polygon of polygons) silk.push(...segmentsOf(polygon))
      } else {
        for (const polygon of polygons) pours.push({ layer: layerName(layer, PRO_LAYER_NAMES), points: polygon.map(point => [point.x_mm, point.y_mm]) })
      }
      continue
    }
    if (type === 'REGION') {
      const polygons = polygonsOf(firstArrayValue(arr))
      if (!polygons.length) {
        skipped++
        continue
      }
      const role = roleOf(arr[3])
      if (role === 'outline') {
        for (const polygon of polygons) outline.push(...segmentsOf(polygon))
      } else if (role === 'copper' || role === 'silk') {
        for (const polygon of polygons) {
          const target = role === 'silk' ? silk : null
          if (target) target.push(...segmentsOf(polygon))
          else pours.push({ layer: layerName(arr[3], PRO_LAYER_NAMES), points: polygon.map(point => [point.x_mm, point.y_mm]) })
        }
      }
      continue
    }
    if (type === 'STRING') {
      continue
    }
    if (type === 'COMPONENT') {
      instances.set(String(arr[1]), { x: Number(arr[4]), y: Number(arr[5]), rotation: Number(arr[6]) })
      continue
    }
    if (type === 'ATTR') {
      if (arr[7] === 'Footprint' && typeof arr[8] === 'string') footprintRefs.set(String(arr[3]), arr[8])
      continue
    }
    if (type === 'PAD') {
      const point = toMm(Number(arr[6]), Number(arr[7]))
      if (!point) {
        skipped++
        continue
      }
      const shapeList = Array.isArray(arr[10]) ? arr[10] : []
      const shapeName = String(shapeList[0] ?? '').toUpperCase()
      const width = Number(shapeList[1])
      const height = Number(shapeList[2])
      pads.push({
        pad_id: `pad-${sequence.i++}`,
        x_mm: point.x_mm,
        y_mm: point.y_mm,
        number: label(arr[5]),
        layer: layerName(arr[4], PRO_LAYER_NAMES),
        ref: '',
        shape: EPRJ_PAD_SHAPES[shapeName] ?? 'ellipse',
        width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0,
        height_mm: Number.isFinite(height) ? height * MM_PER_UNIT_PRO : 0,
        rotation: Number.isFinite(Number(arr[8])) ? Number(arr[8]) : 0,
      })
      if (pads.length > MAX_PCB_PADS) fail('PCB_TOO_LARGE', 'PCB contains too many pads')
      continue
    }
    skipped++
  }

  // Pads from placed footprints (component instances + footprint documents).
  for (const [componentId, instance] of instances) {
    if (pads.length > MAX_PCB_PADS) break
    const footprintUuid = footprintRefs.get(componentId)
    if (!footprintUuid) continue
    const footprintText = footprintMap.get(footprintUuid)
    if (!footprintText) continue
    const rotation = Number.isFinite(instance.rotation) ? instance.rotation : 0
    const theta = rotation * Math.PI / 180
    const cos = Math.cos(theta)
    const sin = Math.sin(theta)
    for (const footLine of footprintText.split(/\r?\n/)) {
      const text = footLine.trim()
      if (!text.startsWith('["PAD"') && !text.startsWith('[["PAD"')) continue
      let arr
      try {
        arr = JSON.parse(text)
      } catch {
        continue
      }
      if (!Array.isArray(arr) || arr[0] !== 'PAD') continue
      const localX = Number(arr[6])
      const localY = Number(arr[7])
      if (!Number.isFinite(localX) || !Number.isFinite(localY)) continue
      const worldX = instance.x + localX * cos - localY * sin
      const worldY = instance.y + localX * sin + localY * cos
      const point = toMm(worldX, worldY)
      if (!point) continue
      const shapeList = Array.isArray(arr[10]) ? arr[10] : []
      const shapeName = String(shapeList[0] ?? '').toUpperCase()
      const width = Number(shapeList[1])
      const height = Number(shapeList[2])
      const padRotation = Number.isFinite(Number(arr[8])) ? Number(arr[8]) : 0
      pads.push({
        pad_id: `pad-${sequence.i++}`,
        x_mm: point.x_mm,
        y_mm: point.y_mm,
        number: label(arr[5]),
        layer: layerName(arr[4], PRO_LAYER_NAMES),
        ref: '',
        shape: EPRJ_PAD_SHAPES[shapeName] ?? 'ellipse',
        width_mm: Number.isFinite(width) ? width * MM_PER_UNIT_PRO : 0,
        height_mm: Number.isFinite(height) ? height * MM_PER_UNIT_PRO : 0,
        rotation: (padRotation + rotation) % 360,
      })
      if (pads.length > MAX_PCB_PADS) break
    }
  }

  // Poured copper polygons stored separately in the coppers table.
  for (const pourText of pourTexts) {
    for (const line of pourText.split(/\r?\n/)) {
      const text = line.trim()
      if (!text.startsWith('["POURED"')) continue
      let arr
      try {
        arr = JSON.parse(text)
      } catch {
        continue
      }
      const polygons = polygonsOf(firstArrayValue(arr))
      for (const polygon of polygons) {
        pours.push({ layer: 'copper', points: polygon.map(point => [point.x_mm, point.y_mm]) })
      }
    }
  }

  if (pads.length === 0 && tracks.length === 0) fail('PCB_NO_PADS', 'No supported PCB elements were found')
  if (title) return { pads, tracks, vias, holes, silk, outline, pours, boardTitle: title, debug: { types: typeCounts }, skipped }
  return { pads, tracks, vias, holes, silk, outline, pours, debug: { types: typeCounts }, skipped }
}

function parseEasyEdaEprj(sqliteBuffer) {
  if (!isSqliteBuffer(sqliteBuffer)) fail('PCB_INVALID', 'Upload is not an EasyEDA local project database')
  const rows = readTableRows(sqliteBuffer)

  const documents = []
  const components = []
  const coppers = []
  for (const row of rows) {
    if (row.table === 'documents') {
      const dataStr = columnValue(row, 'dataStr')
      if (typeof dataStr !== 'string' || !dataStr.includes('DOCTYPE')) continue
      documents.push({ docType: Number(columnValue(row, 'docType')), dataStr, title: String(columnValue(row, 'title') ?? '') })
    } else if (row.table === 'components') {
      const dataStr = columnValue(row, 'dataStr')
      if (typeof dataStr !== 'string') continue
      components.push({ docType: Number(columnValue(row, 'docType')), uuid: String(columnValue(row, 'uuid') ?? ''), dataStr })
    } else if (row.table === 'coppers') {
      const dataStr = columnValue(row, 'dataStr')
      if (typeof dataStr === 'string') coppers.push(dataStr)
    }
  }

  const pcbDocs = documents.filter(doc => doc.docType === 3)
  if (pcbDocs.length) {
    pcbDocs.sort((a, b) => b.dataStr.length - a.dataStr.length)
    const footprintMap = new Map()
    for (const component of components) {
      if (component.docType === 4 && component.uuid) footprintMap.set(component.uuid, component.dataStr)
    }
    return parseEprjPcb(pcbDocs[0].dataStr, footprintMap, coppers, pcbDocs[0].title)
  }

  // Fallback: scan text/blob values for a standalone PCB document (V2/V3).
  let best = null
  let boardTitle = ''
  for (const row of rows) {
    for (const value of row.values) {
      if (typeof value === 'string') {
        if (!looksLikePcbDocument(value)) continue
        try {
          const parsed = parseEasyEdaPcb(value)
          if (!best || parsed.pads.length > best.pads.length) best = parsed
        } catch {
          // Not a PCB document (for example a schematic payload); ignore it.
        }
        continue
      }
      if (Buffer.isBuffer(value) && value.length > 4) {
        if (isZipBuffer(value)) {
          try {
            const parsed = parseEasyEdaEpro(value)
            if (!best || parsed.pads.length > best.pads.length) best = parsed
            if (parsed.boardTitle) boardTitle = parsed.boardTitle
          } catch {
            // Not a project archive.
          }
          continue
        }
        const candidates = [value]
        try {
          candidates.push(inflateRawSync(value))
        } catch {
          // Not deflated.
        }
        for (const candidate of candidates) {
          const text = candidate.toString('utf8')
          if (!looksLikePcbDocument(text)) continue
          try {
            const parsed = parseEasyEdaPcb(text)
            if (!best || parsed.pads.length > best.pads.length) best = parsed
          } catch {
            // Not a PCB document.
          }
        }
        continue
      }
    }
  }

  if (!best) fail('PCB_NO_PADS', 'No PCB document was found in the local project database')
  if (boardTitle) best.boardTitle = boardTitle
  return best
}

// ---- Dispatcher -----------------------------------------------------------

export function parseEasyEdaPcb(sourceText) {
  if (typeof sourceText !== 'string') fail('PCB_BAD_FORMAT', 'PCB source must be text')
  if (sourceText.length > MAX_PCB_BYTES) fail('PCB_TOO_LARGE', 'PCB file exceeds the size limit')

  // Detect a single JSON object (Standard family). Only the JSON parse may be
  // swallowed; Standard-parser errors must propagate.
  let doc = null
  try {
    doc = JSON.parse(sourceText)
  } catch {
    doc = null
  }

  if (doc && typeof doc === 'object' && !Array.isArray(doc)) {
    if (typeof doc.head === 'string') return parseEasyEdaStdPcb(sourceText)
    fail('PCB_UNSUPPORTED', 'Unrecognised PCB file format')
  }

  return parseEasyEdaProPcb(sourceText)
}

export { parseEasyEdaEpro, parseEasyEdaEprj }
