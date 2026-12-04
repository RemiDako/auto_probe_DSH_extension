/**
 * Minimal ZIP archive reader for EasyEDA Pro `.epro` projects.
 *
 * Supports stored (method 0) and deflated (method 8) entries, reads entry
 * names and sizes from the central directory, and enforces per-entry and
 * total decompressed-size budgets to keep hostile archives bounded.
 */

import { inflateRawSync } from 'node:zlib'

export const MAX_ZIP_ENTRY_BYTES = 32 * 1024 * 1024
export const MAX_ZIP_TOTAL_BYTES = 64 * 1024 * 1024

const EOCD_SIGNATURE = 0x06054b50
const CENTRAL_SIGNATURE = 0x02014b50
const LOCAL_SIGNATURE = 0x04034b50

function zipError(message) {
  const error = new Error(message)
  error.code = 'PCB_INVALID'
  return error
}

export function isZipBuffer(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length >= 4 &&
    buffer[0] === 0x50 && buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07)
}

export function listZipEntries(buffer) {
  let eocd = -1
  const minOffset = Math.max(0, buffer.length - 65557)
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw zipError('Not a valid ZIP archive')
  if (buffer.readUInt16LE(eocd + 4) !== 0 || buffer.readUInt16LE(eocd + 6) !== 0) {
    throw zipError('Multi-disk ZIP archives are not supported')
  }
  const entryCount = buffer.readUInt16LE(eocd + 10)
  const centralOffset = buffer.readUInt32LE(eocd + 16)

  let cursor = centralOffset
  const entries = []
  for (let i = 0; i < entryCount; i++) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== CENTRAL_SIGNATURE) {
      throw zipError('Corrupt ZIP central directory')
    }
    const method = buffer.readUInt16LE(cursor + 10)
    const compressedSize = buffer.readUInt32LE(cursor + 20)
    const uncompressedSize = buffer.readUInt32LE(cursor + 24)
    const nameLength = buffer.readUInt16LE(cursor + 28)
    const extraLength = buffer.readUInt16LE(cursor + 30)
    const commentLength = buffer.readUInt16LE(cursor + 32)
    const localOffset = buffer.readUInt32LE(cursor + 42)
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength)
    entries.push({ name, method, compressedSize, uncompressedSize, localOffset })
    cursor += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

export function readZipEntry(buffer, entry, budget) {
  if (entry.uncompressedSize > budget.remaining) {
    throw zipError('ZIP entry exceeds the decompression budget')
  }
  if (entry.localOffset + 30 > buffer.length || buffer.readUInt32LE(entry.localOffset) !== LOCAL_SIGNATURE) {
    throw zipError('Corrupt ZIP local header')
  }
  const nameLength = buffer.readUInt16LE(entry.localOffset + 26)
  const extraLength = buffer.readUInt16LE(entry.localOffset + 28)
  const dataStart = entry.localOffset + 30 + nameLength + extraLength
  if (dataStart + entry.compressedSize > buffer.length) {
    throw zipError('Corrupt ZIP entry data')
  }
  const compressed = buffer.subarray(dataStart, dataStart + entry.compressedSize)

  let data
  if (entry.method === 0) data = compressed
  else if (entry.method === 8) {
    try {
      data = inflateRawSync(compressed)
    } catch {
      throw zipError('Corrupt deflated ZIP entry')
    }
  } else {
    throw zipError(`Unsupported ZIP compression method ${entry.method}`)
  }
  if (data.length !== entry.uncompressedSize) throw zipError('ZIP entry size mismatch')
  budget.remaining -= data.length
  return data
}
