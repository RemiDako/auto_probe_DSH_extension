import { readFileSync } from 'node:fs'
import { parseEasyEdaEprj } from '../pcb.js'

const buffer = readFileSync(process.argv[2])
const parsed = parseEasyEdaEprj(buffer)
console.log('pads', parsed.pads.length)
console.log('tracks', parsed.tracks.length)
console.log('vias', parsed.vias.length)
console.log('holes', parsed.holes.length)
console.log('silk', parsed.silk.length)
console.log('outline', parsed.outline.length)
console.log('pours', parsed.pours.length)
console.log('boardTitle', parsed.boardTitle)
console.log('types', parsed.debug?.types)
console.log('samplePad', JSON.stringify(parsed.pads[0]))
console.log('sampleTrack', JSON.stringify(parsed.tracks[0]))
console.log('samplePourLayer', parsed.pours[0]?.layer)
if (parsed.pads.length) {
  const xs = parsed.pads.map(p => p.x_mm), ys = parsed.pads.map(p => p.y_mm)
  console.log('padX', Math.min(...xs), Math.max(...xs))
  console.log('padY', Math.min(...ys), Math.max(...ys))
}
if (parsed.tracks.length) {
  const xs = parsed.tracks.flatMap(t => [t.x1_mm, t.x2_mm]), ys = parsed.tracks.flatMap(t => [t.y1_mm, t.y2_mm])
  console.log('trackX', Math.min(...xs), Math.max(...xs))
  console.log('trackY', Math.min(...ys), Math.max(...ys))
}
