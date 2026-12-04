import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

let factory = null
globalThis.window = { __ModuleLoader__: { load(definition) { factory = definition.factory } } }
const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
vm.runInThisContext(source, { filename: 'client.js' })
assert.equal(typeof factory, 'function', 'client module did not register a factory')

let idCounter = 0
let stateCalls = 0
let stateOverride = null
let stateOverrideIndex = -1
const react = {
  createElement(type, props, ...children) {
    const merged = { ...(props || {}) }
    if (children.length === 1) merged.children = children[0]
    else if (children.length > 1) merged.children = children
    return { type, props: merged }
  },
  useState(initial) {
    stateCalls += 1
    if (stateOverride !== null && stateCalls === stateOverrideIndex) {
      return [stateOverride, () => {}]
    }
    const value = typeof initial === 'function' ? initial() : initial
    return [value, () => {}]
  },
  useRef(initial) { return { current: initial } },
  useEffect() {},
  useCallback(fn) { return fn },
  useId() { return `id-${++idCounter}` },
}

function render(element, depth = 0) {
  if (element === null || element === undefined || typeof element === 'boolean') return ''
  if (typeof element === 'string' || typeof element === 'number') return String(element)
  if (Array.isArray(element)) return element.map(item => render(item, depth)).join('')
  if (depth > 100) throw new Error('render recursion too deep')
  if (typeof element.type === 'function') return render(element.type(element.props), depth + 1)
  return render(element.props?.children, depth)
}

const translations = {
  title: 'Raspberry Pi 5', guide: 'Status and flying probe',
  bridge: 'PC bridge', checking: 'Checking', connected: 'Reachable', unavailable: 'Unavailable',
  refresh: 'Refresh', refreshing: 'Refreshing', configTitle: 'Wi-Fi connection', configAddress: 'Pi address',
  configCurrent: 'Current address', configLoading: 'Reading', configHint: 'hint', configSave: 'Save',
  pingTitle: 'Communication test', pingSend: 'Send test', device: 'Device status', hostname: 'Hostname',
  model: 'Model', uptime: 'Uptime', unknown: '—', led: 'LED', ledReading: 'Reading',
  autoprobeTitle: 'Flying probe', autoprobeGuide: 'guide',
  apConnection: 'autoprobe', apChecking: 'Checking', apSettings: 'Connection', apAddress: 'Address',
  apAddressHint: 'hint', apSaveAddress: 'Save address', apLaunch: 'Startup link', apPair: 'Pair',
  apPairHint: 'pair hint', apReadOnly: 'Read-only', apPaired: 'Paired', apOperator: 'Operator',
  apProject: 'Project', apNoProject: 'No project is open.', apProjectPath: 'path', apOpen: 'Open',
  apSideUp: 'Side', apTop: 'Top', apBottom: 'Bottom', apDevice: 'Device', apDeviceUnreachable: 'Unreachable',
  apApproval: 'Approval', apMeasure: 'Measurement', apType: 'Type', apPlan: 'Plan', apRun: 'Run',
  apJobs: 'Jobs', apNoJobs: 'No jobs', apSelection: 'Selection', apSelectionHint: 'Click a pin',
  apSearchTitle: 'Search', apSearch: 'search', apBoard: 'Board', apViewerHint: 'hint',
  apZoomIn: 'in', apZoomOut: 'out', apFit: 'fit', apPairRequired: 'Pair first', apEstop: 'E-stop',
  apRefreshing: 'Refreshing', apPairing: 'Pairing', apSaving: 'Saving',
  apAddressFirst: 'Save first', apAddressBad: 'Bad address', apUnreachable: 'Offline',
  apNoDrawing: 'No drawing', apLoadingDrawing: 'Loading', apDrawingError: 'Error', apSearchEmpty: 'none',
  apWarnings: '{count} warnings', apProjectStats: '{components} parts', apProbes: '{flying} probes',
  apDeviceIdle: 'Idle', apDeviceBusy: 'Busy', apDeviceEstop: 'E-stop', apDeviceMock: 'Simulator',
  apProjectOpened: 'opened', apPairedNotice: 'paired', apJobAwaiting: 'awaiting', apJobQueued: 'queued',
  apDeviceChanged: 'changed', apResetDone: 'reset', apNoPad: 'no pad', apOptional: ' (optional)',
  apUnassigned: 'Not set', apUseSelection: 'Use selection', apClear: 'Clear', apAutoVia: 'Auto',
  apProbeVia: 'Probe', apClipVia: 'Clip {n}', apParams: 'Params', apPlanTitle: 'Plan', apManual: 'Attach',
  apApprove: 'Approve', apReject: 'Reject', apCancel: 'Cancel', apApproveNote: 'AI requested this',
  apSourceAi: 'AI', apSourceOperator: 'Operator', apStateAwaiting: 'Awaiting', apStateDone: 'Done',
  apStateFailed: 'Failed', apTypeDc: 'DC voltage', apTypeWave: 'Waveform', apRoleSignal: 'Signal',
  apParamSamples: 'Samples', apSimulated: 'Simulated', apNet: 'Net', apCoordinates: 'Position',
  apSide: 'Side', apPad: 'Pad', apProbe: 'Probe', apScore: 'Score {score}', apNotReachable: 'No',
  apSchematic: 'Schematic', apPage: 'Page {n}', apAlternatives: 'Alternatives',
  apAiSelection: 'AI note', apSelectFirst: 'Select first', apPowered: 'Powered', apUnpowered: 'Off',
  apLastProgress: 'Last', apTime: 'Time', apAddressCol: 'Address', apRw: 'R/W', apAck: 'ACK', apData: 'Data',
  apMosi: 'MOSI', apMiso: 'MISO', apMode: 'Mode', apConnectedToGround: 'Grounded', apNotConnectedToGround: 'Open',
  apSaveDevice: 'Save device', apListSep: '; ',
}

function t(key, params = {}) {
  let text = translations[key] ?? key
  for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
  return text
}

const registrations = []
const tabs = []
const ctx = {
  locale: { bind: () => t, register: () => () => {} },
  effect(fn) { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {} },
  slots: {
    inject(slot, callback) { callback(); return () => {} },
    register(definition, component) { registrations.push({ definition, component }); return () => {} },
  },
  sidebarRightTabs: { register(definition) { tabs.push(definition); return () => {} } },
}

const plugin = factory(name => {
  if (name === 'react') return react
  throw new Error(`unexpected require: ${name}`)
})
plugin.apply(ctx)

const piBody = registrations.find(item => item.definition.key === '@local/dsh-pi5')
assert.ok(piBody, 'Pi body slot was not registered')
assert.equal(registrations.length, 2, 'only the Pi body and title should be registered')
assert.equal(tabs.length, 1, 'the Pi tab is the only sidebar tab')
assert.equal(tabs[0].kind, 'dsh-pi5')

const useTabInfo = () => ({
  tab: { visible: true, signal: new AbortController().signal, actions: { bindCommands: () => () => {} } },
})

function paint(override = null, overrideIndex = -1) {
  stateCalls = 0
  stateOverride = override
  stateOverrideIndex = overrideIndex
  return render(react.createElement(piBody.component, { t, useTabInfo }))
}

const empty = paint()
assert.match(empty, /\.dsh-pi5/)
assert.match(empty, /Checking/)
assert.match(empty, /Measurement/)
assert.match(empty, /E-stop/)
assert.match(empty, /Board/)

const loadedState = {
  config: { loading: false, baseUrl: 'http://127.0.0.1:8775', paired: true, version: '9.9.9', addressDraft: null,
    launch: '', error: null, saveError: null, pairError: null, saving: false, pairing: false },
  conn: 'up', loadError: null,
  project: { loaded: true, name: 'demo', root: 'D:\\boards\\demo', components: 5, nets: 5, pads: 14,
    has_board: true, sheets: [{ index: 0, name: '/' }], warnings: ['a warning'], revision: 1 },
  settings: { side_up: 'top', require_approval: true },
  catalogue: [{ type: 'dc_voltage', label: 'DC', powered: true,
    channels: [{ role: 'signal', label: 'Signal', required: true }],
    params: { samples: { type: 'int', default: 16, min: 1, max: 4096, label: 'Samples' } } }],
  device: { reachable: true, state: 'idle', url: 'mock', probes: [{ id: 'probe', type: 'flying' }, { id: 'clip:1', type: 'clip' }] },
  selection: { ref: 'U1', pin: 'A1', uid: 'U1.A1', net: '/SDA', sheets: [0], source: 'ui' },
  selectionSig: 'sel', pinInfo: { pin: { uid: 'U1.A1', ref: 'U1', pin: 'A1', pin_name: 'SDA', net: '/SDA',
    x_mm: 110, y_mm: 104, side: 'top', size_mm: [1.2, 1.2], shape: 'rect',
    rating: { score: 80, accessible: true, reasons: ['good'] }, sheets: [0],
    alternatives: [{ uid: 'R1.2', pin_name: '', net: '/SDA', score: 70, accessible: true, reasons: [] }] } },
  jobs: [
    { id: 'j1', source: 'ai', state: 'awaiting_approval', created: 1, updated: 1, note: '',
      plan: { measurement: 'dc_voltage', channels: [{ role: 'signal', uid: 'U1.A1', net: '/SDA' }],
        warnings: ['careful'], manual_connections: [] }, progress: [], error: null, result: null },
    { id: 'j2', source: 'ui', state: 'done', created: 2, updated: 2, note: '',
      plan: { measurement: 'waveform', channels: [{ role: 'signal', uid: 'U1.A1', net: '/SDA' }], warnings: [] },
      progress: [{ message: 'done' }], error: null,
      result: { type: 'waveform', samples_v: [0, 1, 0.5],
        stats: { vpp: 1, min_v: 0, max_v: 1, mean_v: 0.5, frequency_hz: 1000 } } },
  ],
  current: 'board', pathDraft: 'D:\\boards\\demo', deviceDraft: null,
  mtype: 'dc_voltage', channels: { signal: { uid: 'U1.A1', ref: 'U1', pin: 'A1', net: '/SDA', via: '' } },
  params: { samples: '16' }, plan: null, planError: null,
  busy: '', notice: { text: 'hello', kind: 'ok' }, configOpen: false, warningsOpen: false,
}
// PiPanel uses three useState calls before it renders the embedded flying-probe section:
// bridge state, Pi config, and ping. The fourth is the autoprobe section state.
const autoprobeStateIndex = 4
const loaded = paint(loadedState, autoprobeStateIndex)
assert.match(loaded, /DC voltage/)
assert.match(loaded, /Approve/)
assert.match(loaded, /Score 80/)
assert.match(loaded, /Samples/)
assert.match(loaded, /1 warnings/)
assert.match(loaded, /Simulator/)
assert.match(loaded, /hello/)

const opened = paint({ ...loadedState, configOpen: true }, autoprobeStateIndex)
assert.match(opened, /Address/)
assert.match(opened, /Unpair/)

const deviceEdit = paint({ ...loadedState, deviceDraft: 'mock' }, autoprobeStateIndex)
assert.match(deviceEdit, /Save device/)
assert.match(deviceEdit, /Cancel/)

console.log('client render smoke test passed', { registrations: registrations.length, tabs: tabs.length,
  emptyChars: empty.length, loadedChars: loaded.length, openedChars: opened.length })
