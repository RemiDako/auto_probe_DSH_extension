window.__ModuleLoader__.load({
  id: '@local/dsh-pi5',
  factory(require) {
    const { createElement: h, useCallback, useEffect, useId, useRef, useState } = require('react');
    const id = '@local/dsh-pi5';
    const kind = 'dsh-pi5';
    const locale = 'localDshPi5';
    const bodySlot = 'sidebar.right.pane.tab';
    const titleSlot = 'sidebar.right.pane.tab.title';
    const en = {
      title: 'Raspberry Pi 5', guide: 'Status, LED and flying-probe measurements',
      bridge: 'PC bridge', checking: 'Checking…', connected: 'Reachable', unavailable: 'Unavailable',
      lastKnown: 'Last known',
      refresh: 'Refresh', refreshing: 'Refreshing…', device: 'Device status',
      pingTitle: 'Communication test', pingSend: 'Send test', pingSending: 'Testing…',
      pingSuccess: 'Pi replied:', pingSaveFirst: 'Save the Wi-Fi address before testing.',
      pingTimeout: 'The communication test timed out. Try again.', pingError: 'Could not complete the communication test.',
      hostname: 'Hostname', model: 'Model', uptime: 'Uptime', unknown: '—',
      durationDay: '{days}d {hours}h {minutes}m', durationHour: '{hours}h {minutes}m',
      durationMinute: '{minutes}m {seconds}s', durationSecond: '{seconds}s',
      led: 'LED', ledOn: 'On', ledOff: 'Off', ledReading: 'Reading LED state…',
      ledSaving: 'Saving…', ledReadOnly: 'Read-only', ledUnknown: 'State unknown',
      ledUnavailable: 'No LED is available through the bridge.',
      bridgeError: 'Could not reach the Pi bridge. Check that it is running, then refresh.',
      notConfigured: 'The Pi bridge is not configured. Check the DSH host configuration.',
      blocked: 'The bridge rejected the request. Check who can access this plugin.',
      piNotConfigured: 'Enter the Pi Wi-Fi address below and save it.',
      configTitle: 'Wi-Fi connection', configAddress: 'Pi HTTP address', configCurrent: 'Current address',
      configUnset: 'Not set', configLoading: 'Reading the address…',
      configHint: 'Use the Pi’s private Wi-Fi IPv4 address and HTTP port, for example http://192.168.1.50:8766.',
      configSave: 'Save address', configSaving: 'Saving address…', configSaved: 'Address saved. Device connectivity is shown separately.',
      configBadRequest: 'Enter a private Wi-Fi IPv4 address and port in the format http://192.168.1.50:8766.',
      configSaveFailed: 'DSH could not save the address. Check the plugin settings and try again.',
      configReadFailed: 'Could not read the current address from DSH. Try refreshing.',
      configUnconfirmed: 'Could not confirm the save with DSH. Refresh to check the current address before trying again.',
      piOffline: 'The bridge could not reach the Pi. Check its Wi-Fi address and HTTP service, then refresh.',
      badRequest: 'The bridge rejected the request format. Check that the plugin and bridge versions match.',
      timeout: 'The Pi bridge timed out. Refresh to try again.',
      badResponse: 'The bridge returned an unexpected response. Check that the plugin and bridge versions match.',
      statusError: 'Could not read device status.', ledError: 'Could not read the LED state.',
      ledWriteError: 'Could not confirm the LED change. Refresh to check its state.',
      ledWriteDenied: 'The bridge did not allow LED writes. Refresh to check its state.',
      autoprobeTitle: 'Flying probe', autoprobeGuide: 'Connect to the local autoprobe app and run a measurement',
      apConnection: 'autoprobe', apConnected: 'Connected', apOffline: 'Offline', apChecking: 'Checking…',
      apOperator: 'Operator', apReadOnly: 'Read-only', apRefresh: 'Refresh', apRefreshing: 'Refreshing…',
      apSettings: 'Connection', apAddress: 'autoprobe address', apSaveAddress: 'Save address', apSaving: 'Saving…',
      apSavedNotice: 'Address saved. Pair again with the link from the new session.',
      apAddressHint: 'Only a loopback address is accepted, for example http://127.0.0.1:8775.',
      apAddressBad: 'Enter a loopback address with a port, such as http://127.0.0.1:8775.',
      apLaunch: 'Startup link', apPair: 'Pair', apPairing: 'Pairing…', apUnpair: 'Unpair', apPaired: 'Paired',
      apPairHint: 'The plugin tries to start autoprobe on this computer automatically. If it is already running or auto-start is off, start it with --port 8775 and paste the ?k= link it prints. The link is sent only to this DSH host and lets this panel act as the operator.',
      apPairRequired: 'Read-only. Pair with autoprobe to select pins, start measurements and approve jobs.',
      apPairRequiredShort: 'Pair with autoprobe first.',
      apPairRejected: 'autoprobe rejected this startup link. The link changes on every start; paste the newest one.',
      apUnreachable: 'The autoprobe app is not reachable. Start it, then refresh.',
      apNotAutoprobe: 'The address did not answer as autoprobe.',
      apRestarted: 'autoprobe restarted, so the old startup link no longer works. Pair again.',
      apForbidden: 'The DSH host rejected the request.',
      apRequestFailed: 'The request failed.',
      apProject: 'Project', apNoProject: 'No project is open.', apProjectPath: 'Project folder or .kicad_pro / .kicad_pcb path',
      apOpen: 'Open', apOpening: 'Opening…', apProjectStats: '{components} parts · {nets} nets · {pads} pads',
      apWarnings: '{count} warnings', apShowWarnings: 'Open project warnings',
      apSideUp: 'Board side up', apTop: 'Top', apBottom: 'Bottom', apApproval: 'AI jobs need my approval',
      apDevice: 'Device', apDeviceMock: 'Simulator', apDeviceIdle: 'Idle', apDeviceBusy: 'Busy', apDeviceEstop: 'E-stop',
      apDeviceUnreachable: 'Unreachable', apDeviceUnreachableHint: 'The probe device is unreachable. Check the Pi service and Wi-Fi, then retry.',
      apChangeDevice: 'Change device address', apReset: 'Reset simulator',
      apProbes: '{flying} probes · {clips} clips', apDevicePrompt: 'Device (Raspberry Pi) address, for example http://192.168.1.50:8000. Enter mock for the built-in simulator.',
      apResetPrompt: 'The simulator is in an emergency stop. Reset it?', apEstop: 'E-stop', apEstopSent: 'Emergency stop sent.',
      apBoard: 'Board', apSheet: 'Sheet {name}', apNoDrawing: 'No drawing is available for this project.',
      apViewerHint: 'Ctrl+wheel to zoom · drag to pan · double-click to fit · click a pad or pin',
      apZoomIn: 'Zoom in', apZoomOut: 'Zoom out', apFit: 'Fit', apLoadingDrawing: 'Loading the drawing…',
      apDrawingError: 'Could not load the drawing.', apSelectFirst: 'Select a pin in the drawing first.',
      apSearch: 'Search references, nets or pin names', apSearchTitle: 'Search', apSearchEmpty: 'No matches.', apComponents: 'Parts', apNets: 'Nets',
      apPins: 'Pins', apPadCount: '{count} pads',
      apSelectionHint: 'Click a pad or pin in the drawing.', apNet: 'Net', apCoordinates: 'Position', apSide: 'Side',
      apPad: 'Pad', apProbe: 'Probe', apScore: 'Score {score}', apNotReachable: 'Unreachable', apSchematic: 'Schematic',
      apPage: 'Page {n}', apAlternatives: 'Other probe points on this net',
      apAiSelection: 'This pin was marked by the AI, not clicked by you. It will not become the measurement point by itself.',
      apUseSelection: 'Use current selection', apAiConfirm: 'The current selection was marked by the AI, not clicked by you.\n\nUse it as the measurement point?',
      apMeasure: 'Measurement', apType: 'Type', apPowered: 'The board must be powered.', apUnpowered: 'The board must be unpowered and discharged.',
      apUnassigned: 'Not set', apAutoVia: 'Auto assign', apProbeVia: 'Flying probe', apClipVia: 'Clip {n}', apClear: 'Clear',
      apPlan: 'Preview plan', apRun: 'Start measurement', apPlanning: 'Planning…', apStarting: 'Starting…', apPlanTitle: 'Plan',
      apManual: 'Attach by hand before starting:', apManualConfirm: 'Attach these clips first:\n\n{list}\n\nAre they connected?',
      apMissingChannel: 'Assign a measurement point to: {roles}', apJobQueued: 'Job submitted. It is waiting in Jobs.',
      apParams: 'Settings', apWarningsLabel: 'Warnings',
      apJobs: 'Jobs', apNoJobs: 'No jobs yet.', apApprove: 'Approve', apReject: 'Reject', apCancel: 'Cancel',
      apApproveNote: 'The AI requested this measurement: the machine will move and probe. Check the board and surroundings before approving.',
      apSourceAi: 'AI', apSourceOperator: 'Operator', apSimulated: 'Simulated data, not a real measurement',
      apTypeDc: 'DC voltage', apTypeWave: 'Analog waveform', apTypeFreq: 'Frequency / duty', apTypeCont: 'Continuity / ground resistance',
      apTypeUart: 'UART', apTypeI2c: 'I2C', apTypeSpi: 'SPI',
      apRoleSignal: 'Signal', apRoleData: 'TX or RX', apRoleSda: 'SDA', apRoleScl: 'SCL', apRoleSck: 'SCK',
      apRoleMosi: 'MOSI', apRoleMiso: 'MISO', apRoleCs: 'CS',
      apParamSamples: 'Samples', apParamSampleRate: 'Sample rate', apParamDuration: 'Duration', apParamGate: 'Gate time',
      apParamBaud: 'Baud', apParamDataBits: 'Data bits', apParamParity: 'Parity', apParamStopBits: 'Stop bits',
      apParamMode: 'Mode (CPOL/CPHA)', apParamBitOrder: 'Bit order',
      apStateAwaiting: 'Awaiting approval', apStateSubmitted: 'Submitted', apStateQueued: 'Queued', apStateMoving: 'Moving',
      apStateProbing: 'Probing', apStateMeasuring: 'Measuring', apStateDone: 'Done', apStateFailed: 'Failed',
      apStateCancelled: 'Cancelled', apStateRejected: 'Rejected',
      apMin: 'Min', apMax: 'Max', apSamples: 'samples', apDuty: 'Duty', apFraming: 'Framing errors', apParity: 'Parity errors',
      apClock: 'Clock', apTime: 'Time', apAddressCol: 'Address', apRw: 'R/W', apAck: 'ACK', apData: 'Data', apMode: 'Mode',
      apMosi: 'MOSI', apMiso: 'MISO', apConnectedToGround: 'Connected to ground', apNotConnectedToGround: 'Not connected to ground',
      apResistance: 'Resistance', apLastProgress: 'Last update', apNote: 'Note', apErrorLabel: 'Error',
      apComponentHint: 'Part selected. Click one of its pins to choose a measurement point.',
      apSelection: 'Selection', apOptional: ' (optional)', apNoPad: 'has no pad on the board, so the probe cannot reach it.',
      apProjectOpened: 'Project opened.', apPairedNotice: 'Paired. The panel can now act as the operator.',
      apAddressFirst: 'Save the address before pairing.', apJobAwaiting: 'Job submitted and waiting for approval.',
      apDeviceChanged: 'Device changed.', apResetDone: 'Simulator reset.',
      apEstopUnconfirmed: 'The emergency stop was not confirmed. Press the physical stop on the machine and check it.',
      apListSep: '; ', apSaveDevice: 'Save',
      apPairAddress: 'Paste the startup link printed by the autoprobe running at {address}, including ?k=….',
    };
    const zh = {
      title: '树莓派 5', guide: '查看状态和 LED，并使用飞针调试',
      bridge: '电脑端连接桥', checking: '正在检查…', connected: '可访问', unavailable: '不可用',
      lastKnown: '上次读数',
      refresh: '刷新', refreshing: '正在刷新…', device: '设备状态',
      pingTitle: '通信测试', pingSend: '发送测试', pingSending: '正在测试…',
      pingSuccess: '树莓派已回复：', pingSaveFirst: '请先保存 Wi-Fi 地址，再发送测试。',
      pingTimeout: '通信测试超时，请重试。', pingError: '无法完成通信测试。',
      hostname: '主机名', model: '型号', uptime: '运行时长', unknown: '—',
      durationDay: '{days} 天 {hours} 小时 {minutes} 分', durationHour: '{hours} 小时 {minutes} 分',
      durationMinute: '{minutes} 分 {seconds} 秒', durationSecond: '{seconds} 秒',
      led: 'LED 指示灯', ledOn: '已开启', ledOff: '已关闭', ledReading: '正在读取指示灯状态…',
      ledSaving: '正在保存…', ledReadOnly: '只读', ledUnknown: '状态未知',
      ledUnavailable: '连接桥未报告可用的指示灯。',
      bridgeError: '无法连接树莓派连接桥。请确认连接桥已运行，再刷新。',
      notConfigured: '尚未配置树莓派连接桥。请检查 DSH 主机配置。',
      blocked: '连接桥拒绝了请求。请检查访问权限。',
      piNotConfigured: '请在下方输入树莓派 Wi-Fi 地址并保存。',
      configTitle: 'Wi-Fi 连接', configAddress: '树莓派 HTTP 地址', configCurrent: '当前地址',
      configUnset: '未设置', configLoading: '正在读取地址…',
      configHint: '请输入树莓派的 Wi-Fi 私有 IPv4 地址和 HTTP 端口，例如 http://192.168.1.50:8766。',
      configSave: '保存地址', configSaving: '正在保存地址…', configSaved: '地址已保存，设备连接状态请查看下方。',
      configBadRequest: '请输入格式为 http://192.168.1.50:8766 的 Wi-Fi 私有 IPv4 地址及端口。',
      configSaveFailed: 'DSH 无法保存地址。请检查插件配置后重试。',
      configReadFailed: '无法从 DSH 读取当前地址。请尝试刷新。',
      configUnconfirmed: '无法确认 DSH 是否已保存。请先刷新查看当前地址，再决定是否重试。',
      piOffline: '连接桥无法访问树莓派。请检查 Wi-Fi 地址和树莓派 HTTP 服务，然后刷新。',
      badRequest: '连接桥无法处理请求格式。请检查插件和连接桥的版本是否匹配。',
      timeout: '连接桥响应超时，请刷新重试。',
      badResponse: '连接桥返回了意外的响应。请检查插件和连接桥的版本是否匹配。',
      statusError: '无法读取设备状态。', ledError: '无法读取指示灯状态。',
      ledWriteError: '无法确认指示灯是否已切换，请刷新查看当前状态。',
      ledWriteDenied: '连接桥不允许修改指示灯。请刷新查看当前状态。',
      autoprobeTitle: '飞针调试', autoprobeGuide: '连接本机 autoprobe 上位机，点引脚并下发测量',
      apConnection: '飞针上位机', apConnected: '已连接', apOffline: '连接断开', apChecking: '正在检查…',
      apOperator: '操作者', apReadOnly: '只读', apRefresh: '刷新', apRefreshing: '正在刷新…',
      apSettings: '连接设置', apAddress: '上位机地址', apSaveAddress: '保存地址', apSaving: '正在保存…',
      apSavedNotice: '地址已保存。请用新上位机打印的链接重新配对。',
      apAddressHint: '只接受本机回环地址，例如 http://127.0.0.1:8775。',
      apAddressBad: '请输入带端口的本机回环地址，例如 http://127.0.0.1:8775。',
      apLaunch: '启动链接', apPair: '配对', apPairing: '正在配对…', apUnpair: '取消配对', apPaired: '已配对',
      apPairHint: '插件会尝试自动启动本机 autoprobe。如果它已经在运行或关闭了自动启动，请用 --port 8775 启动，并粘贴终端打印的带 ?k= 的链接。链接只发给本机 DSH 插件，用来代表你批准任务。',
      apPairRequired: '当前为只读：配对后才能选点、开始测量和批准任务。',
      apPairRequiredShort: '请先配对 autoprobe。',
      apPairRejected: 'autoprobe 拒绝了这条启动链接。链接每次启动都会变，请粘贴最新的那条。',
      apUnreachable: '连不上 autoprobe 上位机。请先启动它，再刷新。',
      apNotAutoprobe: '这个地址上的程序不是 autoprobe。',
      apRestarted: 'autoprobe 已经重新启动，旧的启动链接失效了。请重新配对。',
      apForbidden: 'DSH 主机拒绝了请求。',
      apRequestFailed: '请求失败。',
      apProject: '工程', apNoProject: '还没有打开工程。', apProjectPath: '工程目录或 .kicad_pro / .kicad_pcb 文件路径',
      apOpen: '打开', apOpening: '正在打开…', apProjectStats: '{components} 个器件 · {nets} 个网络 · {pads} 个焊盘',
      apWarnings: '{count} 条警告', apShowWarnings: '打开工程警告',
      apSideUp: '朝上的面', apTop: '顶面', apBottom: '底面', apApproval: 'AI 发起的任务需要我确认',
      apDevice: '设备', apDeviceMock: '模拟设备', apDeviceIdle: '空闲', apDeviceBusy: '忙', apDeviceEstop: '急停',
      apDeviceUnreachable: '连不上', apDeviceUnreachableHint: '飞针设备不可达。请检查 Pi 服务和 Wi-Fi 后重试。',
      apChangeDevice: '修改设备地址', apReset: '复位模拟设备',
      apProbes: '{flying} 飞针 · {clips} 夹子', apDevicePrompt: '设备（树莓派）地址，例如 http://192.168.1.50:8000。填 mock 使用内置模拟设备。',
      apResetPrompt: '模拟设备处于急停状态。复位吗？', apEstop: '急停', apEstopSent: '已发送急停。',
      apBoard: '版图', apSheet: '原理图 {name}', apNoDrawing: '这个工程没有可显示的图形。',
      apViewerHint: 'Ctrl+滚轮缩放 · 按住拖动 · 双击复位 · 点击焊盘或引脚选中',
      apZoomIn: '放大', apZoomOut: '缩小', apFit: '适应窗口', apLoadingDrawing: '正在加载图形…',
      apDrawingError: '加载图形失败。', apSelectFirst: '先在图上点一个引脚。',
      apSearch: '搜索位号 / 网络 / 引脚名，例如 U3、SDA、UART', apSearchTitle: '搜索', apSearchEmpty: '没有匹配项。', apComponents: '器件', apNets: '网络',
      apPins: '引脚', apPadCount: '{count} 个焊盘',
      apSelectionHint: '在版图或原理图上点一个引脚。', apNet: '网络', apCoordinates: '坐标', apSide: '所在面',
      apPad: '焊盘', apProbe: '下针', apScore: '评分 {score}', apNotReachable: '够不着', apSchematic: '原理图',
      apPage: '第 {n} 页', apAlternatives: '同一网络上的其他下针点',
      apAiSelection: '这是 AI 标出的引脚，不是你点的。它不会自动成为测量点。',
      apUseSelection: '用当前选中', apAiConfirm: '当前选中的引脚是 AI 标出的，不是你点的。\n\n用它作为测量点吗？',
      apMeasure: '测量', apType: '类型', apPowered: '被测板需要上电。', apUnpowered: '被测板必须断电并放完电。',
      apUnassigned: '未指定', apAutoVia: '自动分配', apProbeVia: '飞针', apClipVia: '固定夹 {n}', apClear: '清除',
      apPlan: '预览计划', apRun: '开始测量', apPlanning: '正在检查…', apStarting: '正在下发…', apPlanTitle: '计划',
      apManual: '开始之前需要人工接好：', apManualConfirm: '开始之前需要人工接好：\n\n{list}\n\n已经接好了吗？',
      apMissingChannel: '还没有指定测量点：{roles}', apJobQueued: '任务已提交，正在“任务”里等待处理。',
      apParams: '参数', apWarningsLabel: '警告',
      apJobs: '任务', apNoJobs: '还没有任务。', apApprove: '批准执行', apReject: '拒绝', apCancel: '取消',
      apApproveNote: 'AI 请求执行这次测量：设备会移动并下针。确认板子和周围安全后再批准。',
      apSourceAi: 'AI', apSourceOperator: '操作者', apSimulated: '模拟数据，不是真实测量',
      apTypeDc: '直流电压', apTypeWave: '模拟波形', apTypeFreq: '频率 / 占空比', apTypeCont: '通断 / 对地电阻',
      apTypeUart: '串口 (UART)', apTypeI2c: 'I2C', apTypeSpi: 'SPI',
      apRoleSignal: '信号', apRoleData: 'TX 或 RX', apRoleSda: 'SDA', apRoleScl: 'SCL', apRoleSck: 'SCK',
      apRoleMosi: 'MOSI', apRoleMiso: 'MISO', apRoleCs: 'CS',
      apParamSamples: '采样点数', apParamSampleRate: '采样率', apParamDuration: '时长', apParamGate: '门控时间',
      apParamBaud: '波特率', apParamDataBits: '数据位', apParamParity: '校验', apParamStopBits: '停止位',
      apParamMode: '模式 (CPOL/CPHA)', apParamBitOrder: '位序',
      apStateAwaiting: '等待确认', apStateSubmitted: '已提交', apStateQueued: '排队', apStateMoving: '移动中',
      apStateProbing: '下针中', apStateMeasuring: '测量中', apStateDone: '完成', apStateFailed: '失败',
      apStateCancelled: '已取消', apStateRejected: '已拒绝',
      apMin: '最小', apMax: '最大', apSamples: '点', apDuty: '占空比', apFraming: '帧错误', apParity: '校验错误',
      apClock: '时钟', apTime: '时间', apAddressCol: '地址', apRw: '读写', apAck: '应答', apData: '数据', apMode: '模式',
      apMosi: 'MOSI', apMiso: 'MISO', apConnectedToGround: '对地导通', apNotConnectedToGround: '对地不导通',
      apResistance: '电阻', apLastProgress: '最新进度', apNote: '备注', apErrorLabel: '错误',
      apComponentHint: '已选中器件。点它的某个引脚来选择测量点。',
      apSelection: '当前选中', apOptional: '（可选）', apNoPad: '在版图上没有对应的焊盘，不能下针。',
      apProjectOpened: '工程已打开。', apPairedNotice: '配对成功，现在可以代表操作者下发任务。',
      apAddressFirst: '请先保存地址，再配对。', apJobAwaiting: '任务已提交，等待批准。',
      apDeviceChanged: '设备已切换。', apResetDone: '模拟设备已复位。',
      apEstopUnconfirmed: '急停没有得到设备确认。请直接按设备上的急停按钮，并检查设备。',
      apListSep: '；', apSaveDevice: '保存',
      apPairAddress: '请粘贴 {address} 上运行的 autoprobe 打印的启动链接（含 ?k=…）。',
    };

    const css = `
      .dsh-pi5 { box-sizing:border-box; min-width:0; min-height:0; height:100%; overflow:auto;
        padding:14px; color:var(--dsw-alias-label-primary); font-size:var(--dsh-content-font-size-secondary, 13px); line-height:1.45; }
      .dsh-pi5 .pi-toolbar, .dsh-pi5 .pi-card { margin:0 0 10px; }
      .dsh-pi5 .pi-toolbar, .dsh-pi5 .pi-led-row { display:flex; flex-wrap:wrap; align-items:center;
        justify-content:space-between; gap:8px; }
      .dsh-pi5 .pi-bridge { display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap; min-width:0; }
      .dsh-pi5 .pi-muted { color:var(--dsw-alias-label-secondary); }
      .dsh-pi5 .pi-dot { display:inline-block; flex:none; width:7px; height:7px;
        border-radius:50%; corner-shape:round; background:var(--dsw-alias-label-secondary); }
      .dsh-pi5 .pi-dot[data-state="up"] { background:var(--dsw-alias-state-success-primary); }
      .dsh-pi5 .pi-dot[data-state="down"] { background:var(--dsw-alias-state-error-primary); }
      .dsh-pi5 .pi-card { padding:10px 12px; border-radius:12px; background:var(--dsw-alias-card-fill); }
      .dsh-pi5 h3 { margin:0; font-size:inherit; font-weight:600; }
      .dsh-pi5 dl { display:grid; grid-template-columns:minmax(0, 2fr) minmax(0, 3fr);
        gap:6px 8px; margin:8px 0 0; }
      .dsh-pi5 dt, .dsh-pi5 dd { min-width:0; overflow-wrap:anywhere; margin:0; }
      .dsh-pi5 dt { color:var(--dsw-alias-label-secondary); }
      .dsh-pi5 dd { font-variant-numeric:tabular-nums; }
      .dsh-pi5 button { font:inherit; color:inherit; border:1px solid var(--dsw-alias-border-l2);
        background:var(--dsw-alias-card-fill); border-radius:8px; cursor:pointer; }
      .dsh-pi5 button:not([aria-disabled="true"]):not(:disabled):hover { background:var(--dsw-alias-card-fill-hover); }
      .dsh-pi5 button:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:2px; }
      .dsh-pi5 button:disabled, .dsh-pi5 button[aria-disabled="true"] { cursor:default; }
      .dsh-pi5 .pi-refresh { display:inline-flex; min-height:28px; align-items:center; gap:5px; padding:2px 8px; }
      .dsh-pi5 .pi-refresh[aria-disabled="true"] { color:var(--dsw-alias-label-secondary); }
      .dsh-pi5 .pi-note { margin:6px 0 0; overflow-wrap:anywhere; }
      .dsh-pi5 .pi-error { color:var(--dsw-alias-state-error-primary, var(--dsw-alias-label-primary)); }
      .dsh-pi5 .pi-config-form { display:grid; gap:6px; margin-top:8px; }
      .dsh-pi5 .pi-config-form input { box-sizing:border-box; width:100%; min-width:0;
        font:inherit; color:inherit; background:var(--dsw-alias-card-fill); border:1px solid var(--dsw-alias-border-l2);
        border-radius:8px; padding:5px 8px; }
      .dsh-pi5 .pi-config-form input:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:2px; }
      .dsh-pi5 .pi-save { justify-self:start; min-height:30px; padding:3px 9px; }
      .dsh-pi5 .pi-saved { color:var(--dsw-alias-state-success-primary, var(--dsw-alias-label-primary)); }
      .dsh-pi5 .pi-led-control { display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap; }
      .dsh-pi5 .pi-switch { display:inline-grid; place-items:center; min-width:42px; min-height:28px; padding:2px 4px; }
      .dsh-pi5 .pi-track { box-sizing:border-box; width:29px; height:16px; padding:2px; display:flex;
        border-radius:999px; corner-shape:round; background:var(--dsw-alias-label-secondary); }
      .dsh-pi5 .pi-thumb { width:12px; height:12px; border-radius:50%; corner-shape:round;
        background:var(--dsw-alias-switch-thumb); }
      .dsh-pi5 .pi-switch[aria-checked="true"] .pi-track { justify-content:flex-end;
        background:var(--dsw-alias-state-business-primary); }
      .dsh-pi5 .pi-switch[aria-disabled="true"] { opacity:.58; }
    `;

    const apCss = `
      .dsh-ap { box-sizing:border-box; min-width:0; min-height:0; height:100%; overflow:auto;
        padding:0 14px 14px; color:var(--dsw-alias-label-primary); font-size:var(--dsh-content-font-size-secondary, 13px); line-height:1.45; }
      .dsh-ap.ap-embedded { height:auto; overflow:visible; padding:0; }
      .dsh-ap * { box-sizing:border-box; }
      .dsh-ap .ap-sticky { position:sticky; top:0; z-index:6; margin:0 -14px 8px;
        padding:14px 14px 8px; background:var(--dsw-alias-bg-base); }
      .dsh-ap .ap-toolbar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin:0; }
      .dsh-ap .ap-status { display:inline-flex; align-items:center; flex-wrap:wrap; gap:6px; min-width:0; }
      .dsh-ap .ap-dot { display:inline-block; flex:none; width:7px; height:7px; border-radius:50%;
        corner-shape:round; background:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-dot[data-state="up"] { background:var(--dsw-alias-state-success-primary); }
      .dsh-ap .ap-dot[data-state="down"] { background:var(--dsw-alias-state-error-primary); }
      .dsh-ap .ap-muted { color:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-small { font-size:11px; }
      .dsh-ap .ap-error { color:var(--dsw-alias-state-error-primary); overflow-wrap:anywhere; }
      .dsh-ap .ap-ok { color:var(--dsw-alias-state-success-primary); }
      .dsh-ap .ap-card { margin:0 0 10px; padding:10px 12px; border-radius:12px; background:var(--dsw-alias-card-fill); }
      .dsh-ap h3 { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0 0 7px;
        font-size:inherit; font-weight:600; }
      .dsh-ap button { min-height:28px; padding:3px 8px; font:inherit; color:inherit; cursor:pointer;
        background:var(--dsw-alias-card-fill); border:1px solid var(--dsw-alias-border-l2); border-radius:8px; }
      .dsh-ap button:not(:disabled):not([aria-disabled="true"]):hover { background:var(--dsw-alias-card-fill-hover); }
      .dsh-ap button:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:2px; }
      .dsh-ap button:disabled, .dsh-ap button[aria-disabled="true"] { cursor:default; opacity:.55; }
      .dsh-ap button.ap-primary { color:var(--dsw-alias-label-on-color); font-weight:600;
        background:var(--dsw-alias-state-business-primary); border-color:var(--dsw-alias-state-business-primary); }
      .dsh-ap button.ap-danger { color:var(--dsw-alias-label-primary-inverted); font-weight:600;
        background:var(--dsw-alias-state-error-primary); border-color:var(--dsw-alias-state-error-primary); }
      .dsh-ap button.ap-quiet { border-color:transparent; background:transparent; color:var(--dsw-alias-label-secondary); }
      .dsh-ap button.ap-quiet:hover { background:var(--dsw-alias-card-fill-hover); }
      .dsh-ap input, .dsh-ap select { width:100%; min-width:0; padding:5px 8px; font:inherit; color:inherit;
        background:var(--dsw-alias-bg-base); border:1px solid var(--dsw-alias-border-l2); border-radius:8px; }
      .dsh-ap input[type="checkbox"] { width:auto; min-width:0; padding:0; accent-color:var(--dsw-alias-state-business-primary); }
      .dsh-ap input:focus-visible, .dsh-ap select:focus-visible {
        outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:1px; }
      .dsh-ap code { padding:1px 5px; border-radius:4px; background:var(--dsw-alias-bg-base); overflow-wrap:anywhere; }
      .dsh-ap .ap-form { display:grid; gap:6px; margin-top:8px; }
      .dsh-ap .ap-inline-form { display:flex; flex:1; align-items:center; gap:6px; min-width:0; margin:0; }
      .dsh-ap .ap-inline-form input { flex:1; min-width:0; }
      .dsh-ap .ap-row { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:5px 0; }
      .dsh-ap .ap-row > label { flex:none; color:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-row > span { flex:none; color:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-row > input, .dsh-ap .ap-row > select { flex:1; }
      .dsh-ap .ap-row > input[type="checkbox"] { flex:none; }
      .dsh-ap .ap-seg { display:inline-flex; }
      .dsh-ap .ap-seg button { border-radius:0; margin-left:-1px; }
      .dsh-ap .ap-seg button:first-child { border-radius:8px 0 0 8px; margin-left:0; }
      .dsh-ap .ap-seg button:last-child { border-radius:0 8px 8px 0; }
      .dsh-ap .ap-seg button[aria-pressed="true"] { color:var(--dsw-alias-label-on-color); font-weight:600;
        background:var(--dsw-alias-state-business-primary); border-color:var(--dsw-alias-state-business-primary); }
      .dsh-ap .ap-chip { display:inline-flex; align-items:center; padding:0 7px; border-radius:999px; corner-shape:round;
        font-size:11px; line-height:18px; white-space:nowrap; background:var(--dsw-alias-card-fill-hover);
        color:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-chip.ok { background:var(--dsw-alias-state-success-tertiary); color:var(--dsw-alias-state-success-primary); }
      .dsh-ap .ap-chip.warn { background:var(--dsw-alias-state-warn-tertiary); color:var(--dsw-alias-state-warn-label); }
      .dsh-ap .ap-chip.bad { background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent);
        color:var(--dsw-alias-state-error-primary); }
      .dsh-ap .ap-chip.ai { background:var(--dsw-alias-state-business-tertiary); color:var(--dsw-alias-state-business-primary); }
      .dsh-ap .ap-note { margin:6px 0; padding:4px 9px; border-left:3px solid var(--dsw-alias-state-warn-primary);
        border-radius:0 6px 6px 0; background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); }
      .dsh-ap .ap-note.err { border-color:var(--dsw-alias-state-error-primary);
        background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
      .dsh-ap .ap-note.ok { border-color:var(--dsw-alias-state-success-primary);
        background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); }
      .dsh-ap .ap-kv { display:grid; grid-template-columns:minmax(0, 2fr) minmax(0, 3fr); gap:3px 8px; margin:6px 0 0; }
      .dsh-ap .ap-kv dt { color:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-kv dd { min-width:0; margin:0; overflow-wrap:anywhere; }
      .dsh-ap .ap-viewer { position:relative; height:clamp(220px, 38vh, 380px); margin-top:8px; overflow:hidden;
        border:1px solid var(--dsw-alias-border-l2); border-radius:10px; background:#0b1622; }
      .dsh-ap .ap-viewer svg { position:absolute; inset:0; display:block; width:100%; height:100%;
        touch-action:none; cursor:grab; user-select:none; }
      .dsh-ap .ap-viewer svg.dragging { cursor:grabbing; }
      .dsh-ap .ap-viewer svg[hidden] { display:none; }
      .dsh-ap .ap-tabs { display:flex; gap:2px; overflow-x:auto; scrollbar-width:thin; }
      .dsh-ap .ap-tabs button { flex:none; white-space:nowrap; background:transparent; border-color:transparent;
        color:var(--dsw-alias-label-secondary); border-radius:8px 8px 0 0; }
      .dsh-ap .ap-tabs button[aria-selected="true"] { color:var(--dsw-alias-label-primary);
        background:var(--dsw-alias-card-fill-hover); border-color:var(--dsw-alias-border-l2); }
      .dsh-ap .ap-tools { display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; }
      .dsh-ap .ap-tools button { min-height:26px; padding:2px 7px; font-size:11px; }
      .dsh-ap .ap-empty { display:grid; place-items:center; height:100%; padding:18px; text-align:center;
        color:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-viewer > .ap-empty { position:absolute; inset:0; height:auto;
        background:color-mix(in srgb, var(--dsw-alias-bg-base) 86%, transparent); }
      .dsh-ap .ap-chan { margin:6px 0; padding:6px 8px; border:1px dashed var(--dsw-alias-border-l2); border-radius:8px; }
      .dsh-ap .ap-chan .ap-head { display:flex; align-items:center; justify-content:space-between; gap:6px; }
      .dsh-ap .ap-chan .ap-target { min-width:0; font-weight:600; overflow-wrap:anywhere; }
      .dsh-ap .ap-chan .ap-tools { margin-top:5px; }
      .dsh-ap .ap-chan .ap-tools select { flex:1; min-height:26px; padding:2px 6px; }
      .dsh-ap .ap-actions { display:flex; gap:6px; margin-top:8px; }
      .dsh-ap .ap-actions button { flex:1; }
      .dsh-ap .ap-job { margin:7px 0; padding:8px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px;
        background:var(--dsw-alias-card-fill-hover); }
      .dsh-ap .ap-job .ap-head { display:flex; align-items:center; justify-content:space-between; gap:6px; }
      .dsh-ap .ap-job .ap-targets { margin:2px 0; font-size:11px; color:var(--dsw-alias-label-secondary); overflow-wrap:anywhere; }
      .dsh-ap .ap-job pre { max-height:160px; overflow:auto; margin:5px 0; padding:6px; border-radius:6px;
        white-space:pre-wrap; overflow-wrap:anywhere; background:var(--dsw-alias-bg-base); font-size:11px; }
      .dsh-ap .ap-job table { width:100%; border-collapse:collapse; margin-top:4px; font-size:11px; }
      .dsh-ap .ap-job td, .dsh-ap .ap-job th { padding:2px 4px; text-align:left; border-bottom:1px solid var(--dsw-alias-border-l2); }
      .dsh-ap .ap-job canvas { display:block; width:100%; height:92px; margin-top:4px; border-radius:6px;
        background:var(--dsw-alias-bg-base); }
      .dsh-ap .ap-result { margin-top:5px; }
      .dsh-ap .ap-big { font-size:17px; font-weight:700; font-variant-numeric:tabular-nums; }
      .dsh-ap .ap-disclosure { margin:0 0 10px; }
      .dsh-ap .ap-disclosure summary { cursor:pointer; padding:8px 10px; border-radius:8px;
        background:var(--dsw-alias-card-fill); color:var(--dsw-alias-label-secondary); }
      .dsh-ap .ap-disclosure summary:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:2px; }
      .dsh-ap .ap-disclosure[open] summary { border-radius:8px 8px 0 0; }
      .dsh-ap .ap-disclosure .ap-card { margin-top:0; border-radius:0 0 8px 8px; }
      .dsh-ap .ap-list { display:grid; gap:3px; margin:6px 0 0; padding:0; list-style:none; }
      .dsh-ap .ap-list button { width:100%; text-align:start; overflow-wrap:anywhere; }
      .dsh-ap .ap-group { margin:7px 0 2px; color:var(--dsw-alias-label-secondary); font-size:11px; }
      .dsh-ap .ap-item { display:flex; justify-content:space-between; gap:8px; width:100%; padding:3px 6px;
        text-align:start; border:0; background:transparent; border-radius:6px; }
      .dsh-ap .ap-item:hover { background:var(--dsw-alias-card-fill-hover); }
      .dsh-ap .ap-banner { margin:0 0 8px; max-height:120px; overflow:auto; }
      .dsh-ap .ap-select { display:grid; gap:4px; margin:6px 0 0; }
      .dsh-ap .ap-svg .pad.net-hl .cu { fill:#ffe45c !important; opacity:1 !important; }
      .dsh-ap .ap-svg .trk.net-hl { stroke:#ffe45c !important; }
      .dsh-ap .ap-svg .trkvia.net-hl .via { fill:#ffe45c; }
      .dsh-ap .ap-svg .pad.comp-hl .cu { stroke:#00e5ff; stroke-width:.08; }
      .dsh-ap .ap-svg .pad.sel .cu { fill:#fff !important; stroke:#00e5ff; stroke-width:.12; opacity:1 !important; }
      .dsh-ap .ap-svg .pad:hover .cu { stroke:#fff; stroke-width:.06; }
      .dsh-ap .ap-svg .pin.net-hl .pl { stroke:#ff8c00; stroke-width:.45; }
      .dsh-ap .ap-svg .pin.sel .pl { stroke:#e60000; stroke-width:.7; }
      .dsh-ap .ap-svg .pin.has-pad:hover .pl { stroke:#e60000; stroke-width:.45; }
      .dsh-ap .ap-svg .sym.comp-hl .g { stroke:#e60000; }
      .dsh-ap .ap-svg .marker { fill:none; stroke:#00e5ff; stroke-width:.25; pointer-events:none;
        animation:ap-pulse 1.2s ease-in-out infinite; }
      .dsh-ap .ap-svg.ap-sheet .marker { stroke:#e60000; }
      @keyframes ap-pulse { 0%, 100% { opacity:1; } 50% { opacity:.25; } }
    `;
    function glyph(path, size = 16, className) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', className,
        stroke: 'currentColor', strokeWidth: 1.65, strokeLinecap: 'round', strokeLinejoin: 'round',
        focusable: 'false', 'aria-hidden': true, style: { flexShrink: 0 } }, h('path', { d: path }));
    }
    function BoardIcon({ size, className } = {}) {
      return glyph('M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM9 8h5v5H9zM9 17h2m4 0h1M2 8h3m-3 7h3m14-7h3m-3 7h3', size, className);
    }
    function Title({ t }) {
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 } },
        h(BoardIcon), h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, t('title')));
    }

    async function request(path, signal, body, method = body === undefined ? 'GET' : 'PUT', timeoutMs = 15000) {
      const headers = { 'X-DSH-Pi': '1', Accept: 'application/json' };
      const options = { method, headers, cache: 'no-store', credentials: 'same-origin',
        mode: 'same-origin', redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) };
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
      let response;
      try { response = await fetch(`/dsh-pi/${path}`, options); }
      catch (error) { throw { code: error.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK' }; }
      let data;
      try { data = await response.json(); }
      catch (error) {
        if (options.signal.reason?.name === 'TimeoutError') throw { code: 'TIMEOUT' };
        if (response.ok) throw { code: 'BAD_RESPONSE' };
      }
      if (!response.ok) {
        const info = data?.error;
        throw { code: info?.code || data?.code, message: info?.message || data?.message, info, status: response.status };
      }
      if (typeof data?.code === 'string') {
        throw { code: data.code, message: data.message, status: response.status };
      }
      return data;
    }
    function configValue(data) {
      if (typeof data?.piBaseUrl !== 'string') throw { code: 'BAD_RESPONSE' };
      return data.piBaseUrl;
    }
    function configErrorKey(error, saving) {
      if (error?.status === 401 || error?.status === 403 || error?.code === 'FORBIDDEN') return 'blocked';
      if (!saving) return 'configReadFailed';
      if (error?.code === 'BAD_REQUEST' || error?.status === 400 || error?.status === 422) return 'configBadRequest';
      if (error?.code === 'CONFIG_SAVE_FAILED') return 'configSaveFailed';
      return 'configUnconfirmed';
    }
    function statusValue(data) {
      if (typeof data?.hostname !== 'string' || !data.hostname.trim() || typeof data.model !== 'string' ||
          !data.model.trim() || !Number.isFinite(data.uptime_seconds) || data.uptime_seconds < 0) {
        throw { code: 'BAD_RESPONSE' };
      }
      return data;
    }
    function ledValue(data) {
      if (typeof data?.available !== 'boolean' || typeof data.writable !== 'boolean' ||
          (data.available && typeof data.on !== 'boolean') || (data.writable && !data.available)) {
        throw { code: 'BAD_RESPONSE' };
      }
      return data;
    }
    function uptime(t, value) {
      const whole = Math.floor(value);
      const days = Math.floor(whole / 86400), hours = Math.floor(whole / 3600) % 24;
      const minutes = Math.floor(whole / 60) % 60, seconds = whole % 60;
      return t(days ? 'durationDay' : hours ? 'durationHour' : minutes ? 'durationMinute' : 'durationSecond',
        { days, hours, minutes, seconds });
    }
    function errorKey(error, fallback) {
      const code = typeof error?.code === 'string' ? error.code.toUpperCase().replace(/-/g, '_') : '';
      if (['NOT_CONFIGURED', 'BRIDGE_NOT_CONFIGURED', 'CONFIG_REQUIRED'].includes(code)) return 'notConfigured';
      if (code === 'PI_NOT_CONFIGURED') return 'piNotConfigured';
      if (code === 'PI_UNREACHABLE') return 'piOffline';
      if (code === 'BRIDGE_UNREACHABLE') return 'bridgeError';
      if (code === 'FORBIDDEN' || code === 'UNAUTHORIZED') return 'blocked';
      if (fallback === 'ledWriteError') {
        if (error?.status === 403 || ['LED_READ_ONLY', 'LED_NOT_WRITABLE', 'LED_UNAVAILABLE', 'READ_ONLY'].includes(code)) {
          return 'ledWriteDenied';
        }
        return fallback;
      }
      if (code === 'LED_UNAVAILABLE') return 'ledUnavailable';
      if (code === 'BAD_REQUEST') return 'badRequest';
      if (code === 'BAD_RESPONSE' || code === 'BRIDGE_BAD_RESPONSE' || code === 'INVALID_RESPONSE') return 'badResponse';
      if (error?.status === 504 || code === 'TIMEOUT' || code === 'BRIDGE_TIMEOUT') return 'timeout';
      if (error?.status === 401 || error?.status === 403 || code === 'FORBIDDEN' || code === 'UNAUTHORIZED') return 'blocked';
      return fallback;
    }

    const blank = { bridge: 'checking', status: null, led: null, busy: 'read',
      bridgeError: null, statusError: null, ledError: null };

    function PiPanel({ t, useTabInfo }) {
      const { tab: { visible, signal, actions } } = useTabInfo();
      const ledLabelId = useId();
      const ledStateId = useId();
      const addressId = useId();
      const addressHintId = useId();
      const [state, setState] = useState(blank);
      const [config, setConfig] = useState({ saved: null, draft: null, reading: true, readError: null, saveNotice: null });
      const [ping, setPing] = useState(null);
      const pending = useRef(null);

      const refresh = useCallback(async (afterSave = false) => {
        if (!visible || signal.aborted || pending.current) return;
        const job = new AbortController();
        pending.current = job;
        setPing(null);
        setState(previous => ({ ...previous, bridge: 'checking', busy: 'read',
          bridgeError: null, statusError: null, ledError: null }));
        setConfig(previous => ({ ...previous, reading: true, readError: null }));
        // The config route belongs to DSH, not FastAPI: keep it usable even if the Pi or bridge is down.
        const readConfig = request('config', job.signal).then(configValue)
          .then(saved => {
            if (!job.signal.aborted) setConfig(previous => ({ ...previous, saved, reading: false }));
          }, error => {
            if (!job.signal.aborted) setConfig(previous => ({ ...previous, reading: false, readError: configErrorKey(error, false) }));
          });
        try {
          try {
            // A saved config can restart FastAPI; allow a short, bounded warm-up before reporting it offline.
            for (let attempt = 0; ; attempt++) {
              try {
                if ((await request('health', job.signal))?.ok !== true) throw { code: 'BAD_RESPONSE' };
                break;
              } catch (error) {
                if (job.signal.aborted || afterSave !== true || attempt >= 3 ||
                    !['BRIDGE_UNREACHABLE', 'NETWORK'].includes(error?.code)) throw error;
                await new Promise(resolve => setTimeout(resolve, 400));
                if (job.signal.aborted) return;
              }
            }
          } catch (error) {
            if (!job.signal.aborted) setState(previous => ({ ...previous, bridge: 'down', busy: null,
              bridgeError: errorKey(error, 'bridgeError') }));
            return;
          }
          if (job.signal.aborted) return;
          setState(previous => ({ ...previous, bridge: 'up' }));
          const [status, led] = await Promise.allSettled([
            request('status', job.signal).then(statusValue), request('led', job.signal).then(ledValue),
          ]);
          if (!job.signal.aborted) setState(previous => ({ ...previous, bridge: 'up', busy: null,
            status: status.status === 'fulfilled' ? status.value : previous.status,
            led: led.status === 'fulfilled' ? led.value : previous.led,
            statusError: status.status === 'rejected' ? errorKey(status.reason, 'statusError') : null,
            ledError: led.status === 'rejected' ? errorKey(led.reason, 'ledError') : null,
          }));
        } finally {
          await readConfig;
          if (pending.current === job) pending.current = null;
        }
      }, [signal, visible]);

      async function testCommunication() {
        if (!visible || signal.aborted || pending.current || !config.saved || config.reading || config.readError ||
            (config.draft ?? config.saved).trim() !== config.saved) return;
        const job = new AbortController();
        pending.current = job;
        setPing(null);
        setState(previous => ({ ...previous, busy: 'ping' }));
        try {
          const data = await request('ping', job.signal);
          if (data?.value !== 'PI_PONG') throw { code: 'BAD_RESPONSE' };
          if (!job.signal.aborted) setPing({ value: data.value });
        } catch (error) {
          if (!job.signal.aborted) {
            const timedOut = error?.status === 504 || ['TIMEOUT', 'BRIDGE_TIMEOUT'].includes(error?.code);
            setPing({ error: timedOut ? 'pingTimeout' : errorKey(error, 'pingError') });
          }
        } finally {
          if (pending.current === job) {
            pending.current = null;
            if (!job.signal.aborted) setState(previous => ({ ...previous, busy: null }));
          }
        }
      }

      async function saveAddress(event) {
        event.preventDefault();
        if (!visible || signal.aborted || pending.current) return;
        const piBaseUrl = (config.draft ?? config.saved ?? '').trim();
        if (!piBaseUrl || piBaseUrl === config.saved) return;
        const job = new AbortController();
        pending.current = job;
        setPing(null);
        setState(previous => ({ ...previous, busy: 'config' }));
        setConfig(previous => ({ ...previous, saveNotice: null }));
        try {
          const saved = configValue(await request('config', job.signal, { piBaseUrl }));
          if (job.signal.aborted) return;
          setConfig(previous => ({ ...previous, saved, draft: null, readError: null, saveNotice: { ok: true, key: 'configSaved' } }));
          setState({ ...blank });
          if (pending.current === job) pending.current = null;
          void refresh(true);
        } catch (error) {
          if (job.signal.aborted) return;
          setState(previous => ({ ...previous, busy: null }));
          setConfig(previous => ({ ...previous, saveNotice: { ok: false, key: configErrorKey(error, true) } }));
        } finally {
          if (pending.current === job) pending.current = null;
        }
      }

      useEffect(() => {
        if (!visible || signal.aborted) return;
        const cancel = () => {
          pending.current?.abort();
          pending.current = null;
        };
        signal.addEventListener('abort', cancel);
        const unbind = actions.bindCommands({ refresh });
        void refresh();
        return () => { signal.removeEventListener('abort', cancel); unbind(); cancel(); };
      }, [actions, refresh, signal, visible]);

      async function toggle() {
        if (!visible || signal.aborted || pending.current || state.busy || state.bridge !== 'up' || state.ledError ||
            !state.led?.available || !state.led.writable) return;
        const job = new AbortController();
        pending.current = job;
        const on = !state.led.on;
        setState(previous => ({ ...previous, busy: 'write', ledError: null }));
        try {
          const led = ledValue(await request('led', job.signal, { on }));
          if (!led.available || led.on !== on) throw { code: 'BAD_RESPONSE' };
          if (!job.signal.aborted) setState(previous => ({ ...previous, led, busy: null }));
        } catch (error) {
          if (!job.signal.aborted) setState(previous => ({ ...previous,
            busy: null, ledError: errorKey(error, 'ledWriteError') }));
        } finally {
          if (pending.current === job) pending.current = null;
        }
      }

      const { bridge, status, led, busy, bridgeError, statusError, ledError } = state;
      const ledKnown = led?.available === true;
      const ledStale = Boolean(ledError || bridgeError);
      const ledDisabled = Boolean(busy || ledStale || !ledKnown || !led.writable);
      const sharedError = !bridgeError && statusError && statusError === ledError ? statusError : null;
      const ledStatus = busy === 'write' ? t('ledSaving') : busy === 'read' ? t('ledReading') : ledStale
        ? t('ledUnknown') : ledKnown
        ? `${t(led.on ? 'ledOn' : 'ledOff')}${led.writable ? '' : ` · ${t('ledReadOnly')}`}`
        : t(led?.available === false ? 'unavailable' : 'ledUnknown');
      const fields = [
        ['hostname', status?.hostname], ['model', status?.model],
        ['uptime', status && uptime(t, status.uptime_seconds)],
      ];
      const notice = key => key && h('p', { className: 'pi-note pi-error', role: 'alert' }, t(key));

      const currentAddress = config.draft ?? config.saved ?? '';
      const pingDirty = Boolean(config.saved && currentAddress.trim() !== config.saved);
      const pingHintId = `${addressId}-ping-hint`;
      const pingDisabled = Boolean(busy || config.reading || config.readError || !config.saved || pingDirty);
      return h('div', { className: 'dsh-pi5' }, h('style', null, css),
        h('div', { className: 'pi-toolbar' },
          h('div', { className: 'pi-bridge', role: 'status' },
            h('span', { className: 'pi-dot', 'data-state': bridge, 'aria-hidden': true }),
            h('span', { className: 'pi-muted' }, t('bridge')),
            h('strong', null, t(bridge === 'up' ? 'connected' : bridge === 'down' ? 'unavailable' : 'checking'))),
          h('button', { type: 'button', className: 'pi-refresh', 'aria-disabled': Boolean(busy), onClick: refresh },
            glyph('M20 4v5h-5M20 9a8 8 0 1 0 .1 5', 14), t(busy === 'read' ? 'refreshing' : 'refresh'))),
        h('section', { className: 'pi-card' },
          h('h3', null, t('configTitle')),
          h('dl', null, h('dt', null, t('configCurrent')),
            h('dd', { dir: config.saved ? 'ltr' : undefined }, config.saved || t(config.reading && config.saved === null ? 'configLoading' : config.saved === null ? 'unknown' : 'configUnset'))),
          h('form', { className: 'pi-config-form', onSubmit: saveAddress },
            h('label', { htmlFor: addressId }, t('configAddress')),
            h('input', { id: addressId, value: config.draft ?? config.saved ?? '', type: 'text', inputMode: 'url',
              spellCheck: false, autoCapitalize: 'none', autoComplete: 'off', maxLength: 128, dir: 'ltr',
              readOnly: busy === 'config' || busy === 'ping', 'aria-describedby': addressHintId,
              onChange: event => { const draft = event.target.value; setPing(null); setConfig(previous => ({ ...previous, draft, saveNotice: null })); } }),
            h('small', { id: addressHintId, className: 'pi-muted' }, t('configHint')),
            h('button', { type: 'submit', className: 'pi-save', disabled: Boolean(busy || config.reading) ||
              !(config.draft ?? config.saved ?? '').trim() || (config.draft ?? config.saved ?? '').trim() === config.saved },
            t(busy === 'config' ? 'configSaving' : 'configSave'))),
          config.saveNotice?.ok && h('p', { className: 'pi-note pi-saved', role: 'status' }, t(config.saveNotice.key)),
          config.saveNotice && !config.saveNotice.ok && notice(config.saveNotice.key),
          notice(config.readError)),
        h('section', { className: 'pi-card' },
          h('div', { className: 'pi-led-row' },
            h('h3', null, t('pingTitle')),
            h('button', { type: 'button', className: 'pi-refresh', 'aria-disabled': pingDisabled, 'aria-describedby': pingDirty ? pingHintId : undefined, onClick: testCommunication },
              t(busy === 'ping' ? 'pingSending' : 'pingSend'))),
          pingDirty && h('p', { id: pingHintId, className: 'pi-note pi-muted' }, t('pingSaveFirst')),
          h('div', { role: 'status' }, busy === 'ping' ? h('p', { className: 'pi-note pi-muted' }, t('pingSending'))
            : ping?.value !== undefined && h('p', { className: 'pi-note pi-saved' }, t('pingSuccess'), ' ', h('code', null, ping.value))),
          notice(ping?.error)),
        (bridgeError || sharedError) && h('div', { className: 'pi-card' }, notice(bridgeError || sharedError)),
        h('section', { className: 'pi-card', 'aria-busy': busy === 'read' },
          h('h3', null, t('device')),
          status && (busy === 'read' || bridgeError || statusError) && h('p', { className: 'pi-muted pi-note' }, t('lastKnown')),
          h('dl', null, fields.flatMap(([key, value]) => [
            h('dt', { key: `${key}-label` }, t(key)), h('dd', { key }, value ?? t('unknown')),
          ])), !sharedError && notice(statusError)),
        h('section', { className: 'pi-card' },
          h('div', { className: 'pi-led-row' },
            h('h3', { id: ledLabelId }, t('led')),
            h('div', { className: 'pi-led-control' },
              h('span', { className: 'pi-muted', id: ledStateId, role: 'status' }, ledStatus),
              h('button', { type: 'button', className: 'pi-switch',
                role: ledKnown && !ledStale ? 'switch' : undefined,
                'aria-checked': ledKnown && !ledStale ? led.on : undefined,
                'aria-labelledby': ledLabelId, 'aria-describedby': ledStateId,
                'aria-disabled': ledDisabled, onClick: toggle },
                ledKnown && !ledStale ? h('span', { className: 'pi-track', 'aria-hidden': true }, h('span', { className: 'pi-thumb' }))
                  : h('span', { 'aria-hidden': true }, t('unknown'))))),
          !busy && !ledStale && led?.available === false && h('p', { className: 'pi-muted pi-note' }, t('ledUnavailable')),
          !sharedError && notice(ledError)),
        h(AutoprobeSection, { t, visible, signal }));
    }

    /* ------------------------------------------------------------ autoprobe */
    const apTypeKeys = {
      dc_voltage: 'apTypeDc', waveform: 'apTypeWave', frequency: 'apTypeFreq', continuity: 'apTypeCont',
      uart: 'apTypeUart', i2c: 'apTypeI2c', spi: 'apTypeSpi',
    }
    const apRoleKeys = {
      signal: 'apRoleSignal', data: 'apRoleData', sda: 'apRoleSda', scl: 'apRoleScl',
      sck: 'apRoleSck', mosi: 'apRoleMosi', miso: 'apRoleMiso', cs: 'apRoleCs',
    }
    const apParamKeys = {
      samples: 'apParamSamples', sample_rate_hz: 'apParamSampleRate', duration_ms: 'apParamDuration',
      gate_ms: 'apParamGate', baud: 'apParamBaud', data_bits: 'apParamDataBits', parity: 'apParamParity',
      stop_bits: 'apParamStopBits', mode: 'apParamMode', bit_order: 'apParamBitOrder',
    }
    const apStateKeys = {
      awaiting_approval: ['apStateAwaiting', 'warn'], submitted: ['apStateSubmitted', ''],
      queued: ['apStateQueued', ''], moving: ['apStateMoving', ''], probing: ['apStateProbing', ''],
      measuring: ['apStateMeasuring', ''], done: ['apStateDone', 'ok'], failed: ['apStateFailed', 'bad'],
      cancelled: ['apStateCancelled', 'bad'], rejected: ['apStateRejected', 'bad'],
    }
    const apFinal = new Set(['done', 'failed', 'cancelled', 'rejected'])
    const apOperatorOnly = new Set(['pair_required', 'operator_only'])

    function apRequest(path, signal, body, method) {
      const verb = method || (body === undefined ? 'GET' : 'POST');
      return request(`autoprobe/${path}`, signal, body, verb, 30000);
    }

    async function apSvg(path, signal) {
      let response;
      try {
        response = await fetch(`/dsh-pi/autoprobe/${path}`, {
          headers: { 'X-DSH-Pi': '1', Accept: 'image/svg+xml' }, cache: 'no-store',
          credentials: 'same-origin', mode: 'same-origin', redirect: 'error',
          signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
        });
      } catch { throw { code: 'NETWORK', message: '' }; }
      if (!response.ok) throw { code: `HTTP_${response.status}`, message: '' };
      const text = await response.text();
      if (!text.length || text.length > 64 * 1024 * 1024) throw { code: 'BAD_RESPONSE', message: '' };
      return text;
    }

    function apConfigValue(data) {
      if (typeof data?.baseUrl !== 'string' || typeof data.paired !== 'boolean') throw { code: 'BAD_RESPONSE', message: '' };
      return { baseUrl: data.baseUrl, paired: data.paired, version: typeof data.version === 'string' ? data.version : null };
    }

    function apMessage(t, error, fallback) {
      const code = String(error?.code || '').toUpperCase();
      if (code === 'PAIR_REQUIRED' || code === 'OPERATOR_ONLY') return t('apPairRequired');
      if (code === 'PAIR_REJECTED' || code === 'BAD_LAUNCH') return t('apPairRejected');
      if (code === 'FORBIDDEN') return t('apForbidden');
      if (error?.status === 401 || error?.status === 403) return t('apForbidden');
      if (typeof error?.message === 'string' && error.message.trim()) return error.message;
      if (code === 'AUTOPROBE_UNREACHABLE' || code === 'AUTOPROBE_TIMEOUT' || code === 'TIMEOUT' || code === 'NETWORK') return t('apUnreachable');
      if (code === 'NOT_AUTOPROBE') return t('apNotAutoprobe');
      return t(fallback || 'apRequestFailed');
    }

    function apTypeLabel(t, type, fallback) {
      return apTypeKeys[type] ? t(apTypeKeys[type]) : (fallback || type);
    }
    function apRoleLabel(t, role, fallback) {
      return apRoleKeys[role] ? t(apRoleKeys[role]) : (fallback || role);
    }
    function apParamLabel(t, name, fallback) {
      return apParamKeys[name] ? t(apParamKeys[name]) : (fallback || name);
    }
    function apViaLabel(t, via) {
      if (!via) return t('apAutoVia');
      if (via === 'probe') return t('apProbeVia');
      const flying = /^probe:(\d+)$/.exec(via);
      if (flying) return `${t('apProbeVia')} ${flying[1]}`;
      const clip = /^clip:(\d+)$/.exec(via);
      if (clip) return t('apClipVia', { n: clip[1] });
      return via;
    }
    function apFmtSI(value, unit) {
      if (!Number.isFinite(value)) return '—';
      const abs = Math.abs(value);
      if (abs >= 1e6) return `${(value / 1e6).toFixed(3)} M${unit}`;
      if (abs >= 1e3) return `${(value / 1e3).toFixed(3)} k${unit}`;
      if (abs >= 1 || value === 0) return `${value.toFixed(3)} ${unit}`;
      if (abs >= 1e-3) return `${(value * 1e3).toFixed(3)} m${unit}`;
      return `${(value * 1e6).toFixed(3)} µ${unit}`;
    }
    function apNum(value, digits = 3) {
      return Number.isFinite(value) ? value.toFixed(digits) : '—';
    }
    function apSideLabel(t, side) {
      if (side === 'top') return t('apTop');
      if (side === 'bottom') return t('apBottom');
      if (side === 'both') return `${t('apTop')}/${t('apBottom')}`;
      return side || '—';
    }
    function apParamDefaults(spec) {
      const out = {};
      for (const [name, param] of Object.entries(spec?.params || {})) out[name] = String(param.default ?? '');
      return out;
    }
    function apChooseView(project, current) {
      if (!project?.loaded) return null;
      if (current === 'board' && project.has_board) return current;
      if (typeof current === 'string' && current.startsWith('sheet') &&
          (project.sheets || []).some(sheet => `sheet${sheet.index}` === current)) return current;
      return project.has_board ? 'board' : (project.sheets?.length ? `sheet${project.sheets[0].index}` : null);
    }
    function apCssEscape(value) {
      const text = String(value ?? '');
      if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(text);
      return text.replace(/["\\]/g, '\\$&');
    }
    function apParseBox(svg) {
      const parts = (svg.getAttribute('viewBox') || '0 0 1 1').split(/\s+/).map(Number);
      return parts.length === 4 && parts.every(Number.isFinite) ? parts : [0, 0, 1, 1];
    }
    function apSetBox(svg, box) {
      svg.setAttribute('viewBox', box.map(value => +value.toFixed(4)).join(' '));
    }
    function apSvgPoint(svg, clientX, clientY) {
      const point = svg.createSVGPoint();
      point.x = clientX; point.y = clientY;
      const ctm = svg.getScreenCTM();
      return ctm ? point.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
    }
    function apFocusOn(svg, x, y, span) {
      const box = apParseBox(svg);
      const inside = x > box[0] + box[2] * 0.1 && x < box[0] + box[2] * 0.9 &&
        y > box[1] + box[3] * 0.1 && y < box[1] + box[3] * 0.9;
      if (inside && box[2] <= span * 4) return;
      const width = Math.min(box[2], span * 2.5);
      const height = width * box[3] / box[2];
      apSetBox(svg, [x - width / 2, y - height / 2, width, height]);
    }
    function apSanitizeSvg(svg) {
      for (const node of svg.querySelectorAll('script,foreignObject,iframe,object,embed')) node.remove();
      const elements = [svg, ...svg.querySelectorAll('*')];
      for (const element of elements) {
        for (const attribute of [...element.attributes]) {
          const name = attribute.name.toLowerCase();
          if (name.startsWith('on')) element.removeAttribute(attribute.name);
          else if ((name === 'href' || name === 'xlink:href') && /^\s*(?:javascript|data:text\/html)/i.test(attribute.value)) {
            element.removeAttribute(attribute.name);
          }
        }
      }
    }
    function apScopeSvg(svg) {
      const board = svg.classList.contains('board');
      svg.classList.add('ap-svg', board ? 'ap-board' : 'ap-sheet');
      const style = svg.querySelector('style');
      if (style) style.textContent = style.textContent.replace(/\.board\b/g, '.ap-board').replace(/\.sheet\b/g, '.ap-sheet');
    }
    function apApplySide(svg, sideUp) {
      svg.classList.toggle('view-top', sideUp === 'top');
      svg.classList.toggle('view-bottom', sideUp === 'bottom');
      const group = svg.querySelector('#board-view');
      if (!group) return;
      if (sideUp === 'bottom') group.setAttribute('transform', `translate(${2 * Number(svg.dataset.cx)} 0) scale(-1 1)`);
      else group.removeAttribute('transform');
    }

    function ApViewer({ t, project, sideUp, current, onCurrent, selection, canPick, onPick, onNotice, initializing }) {
      const hostRef = useRef(null);
      const viewsRef = useRef(new Map());
      const mountedRef = useRef(true);
      const ctrlRef = useRef(null);
      const pickRef = useRef(onPick);
      const canPickRef = useRef(canPick);
      const noticeRef = useRef(onNotice);
      const sideRef = useRef(sideUp);
      const currentRef = useRef(current);
      pickRef.current = onPick;
      canPickRef.current = canPick;
      noticeRef.current = onNotice;
      sideRef.current = sideUp;
      currentRef.current = current;
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState(null);
      const [reload, setReload] = useState(0);
      const [tick, setTick] = useState(0);

      useEffect(() => {
        mountedRef.current = true;
        ctrlRef.current = new AbortController();
        return () => {
          mountedRef.current = false;
          ctrlRef.current?.abort();
        };
      }, []);

      function paint() {
        const selected = selection;
        for (const [key, record] of viewsRef.current) {
          const svg = record.svg;
          for (const node of svg.querySelectorAll('.sel, .net-hl, .comp-hl')) node.classList.remove('sel', 'net-hl', 'comp-hl');
          const overlay = svg.querySelector('.overlay');
          if (overlay) overlay.replaceChildren();
          if (!selected) continue;
          if (selected.net) {
            for (const node of svg.querySelectorAll(`[data-net="${apCssEscape(selected.net)}"]`)) node.classList.add('net-hl');
          }
          if (selected.ref && selected.pin === undefined) {
            for (const node of svg.querySelectorAll(`.pad[data-ref="${apCssEscape(selected.ref)}"], .sym[data-ref="${apCssEscape(selected.ref)}"]`)) node.classList.add('comp-hl');
          }
          let marks = [];
          if (key === 'board' && selected.uid) {
            marks = [...svg.querySelectorAll(`.pad[data-uid="${apCssEscape(selected.uid)}"]`)];
          } else if (key !== 'board' && selected.ref && selected.pin !== undefined) {
            marks = [...svg.querySelectorAll(`.pin[data-ref="${apCssEscape(selected.ref)}"][data-num="${apCssEscape(selected.pin)}"]`)];
          }
          for (const mark of marks) {
            mark.classList.add('sel');
            if (svg.hasAttribute('hidden') || !overlay) continue;
            const shape = mark.querySelector('.cu, .pl') || mark;
            let box;
            try { box = shape.getBBox ? shape.getBBox() : null; } catch { box = null; }
            if (!box || !(box.width > 0) || !(box.height > 0)) continue;
            let cx = box.x + box.width / 2, cy = box.y + box.height / 2;
            const shapeCtm = shape.getCTM && shape.getCTM();
            const overlayCtm = overlay.getCTM && overlay.getCTM();
            if (shapeCtm && overlayCtm) {
              const point = svg.createSVGPoint();
              point.x = cx; point.y = cy;
              const mapped = point.matrixTransform(overlayCtm.inverse().multiply(shapeCtm));
              cx = mapped.x; cy = mapped.y;
            }
            const radius = Math.max(box.width, box.height) / 2 + (key === 'board' ? 0.6 : 1.2);
            const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            marker.setAttribute('class', 'marker');
            marker.setAttribute('cx', cx);
            marker.setAttribute('cy', cy);
            marker.setAttribute('r', radius);
            overlay.append(marker);
            if (key === currentRef.current) {
              let fx = cx;
              if (key === 'board' && sideRef.current === 'bottom') fx = 2 * Number(svg.dataset.cx) - cx;
              apFocusOn(svg, fx, cy, key === 'board' ? 12 : 45);
            }
          }
        }
      }

      useEffect(() => { paint(); }, [selection, current, sideUp, tick]);

      useEffect(() => {
        const record = viewsRef.current.get('board');
        if (!record) return;
        apApplySide(record.svg, sideUp);
        setTick(value => value + 1);
      }, [sideUp]);

      useEffect(() => {
        if (!project?.loaded || !current) return;
        let active = true;
        setError(null);
        setLoading(false);
        (async () => {
          let record = viewsRef.current.get(current);
          if (!record) {
            setLoading(true);
            setError(null);
            try {
              const text = await apSvg(current === 'board' ? 'api/board.svg' : `api/sheets/${current.slice(5)}.svg`, ctrlRef.current.signal);
              if (!active || !mountedRef.current) return;
              const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
              if (!doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
                throw new Error('not svg');
              }
              const svg = document.importNode(doc.documentElement, true);
              apSanitizeSvg(svg);
              apScopeSvg(svg);
              svg.setAttribute('role', 'img');
              svg.setAttribute('aria-label', current === 'board' ? t('apBoard') : t('apSheet', { name: current.slice(5) }));
              svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
              svg.dataset.home = svg.getAttribute('viewBox');
              hostRef.current?.append(svg);
              apAttachPanZoom(svg, {
                onPick: target => {
                  if (!canPickRef.current) { noticeRef.current(t('apPairRequired')); return; }
                  const box = target.closest?.('.sheetbox');
                  if (box) {
                    const index = Number(box.dataset.target);
                    if (index >= 0) onCurrent(`sheet${index}`);
                    return;
                  }
                  const hit = target.closest?.('.pad, .pin');
                  if (!hit) return;
                  if (hit.classList.contains('pwr')) return;
                  if (hit.classList.contains('no-pad')) {
                    noticeRef.current(`${hit.dataset.ref}.${hit.dataset.num} ${t('apNoPad')}`);
                    return;
                  }
                  if (hit.dataset.uid) pickRef.current({ uid: hit.dataset.uid });
                  else pickRef.current({ ref: hit.dataset.ref, pin: hit.dataset.num });
                },
              });
              record = { svg };
              viewsRef.current.set(current, record);
              setLoading(false);
              if (current === 'board') apApplySide(svg, sideRef.current);
              setTick(value => value + 1);
            } catch (loadError) {
              if (active && mountedRef.current) {
                setLoading(false);
                setError(loadError?.code === 'NETWORK' ? 'apUnreachable' : 'apDrawingError');
              }
              return;
            }
          }
          if (!active || !mountedRef.current) return;
          for (const [key, item] of viewsRef.current) item.svg.toggleAttribute('hidden', key !== current);
          if (current === 'board') apApplySide(record.svg, sideRef.current);
          setTick(value => value + 1);
        })();
        return () => { active = false; };
      }, [current, project?.revision, reload]);

      function zoom(factor) {
        const svg = viewsRef.current.get(current)?.svg;
        if (!svg) return;
        const home = (svg.dataset.home || svg.getAttribute('viewBox') || '0 0 1 1').split(/\s+/).map(Number);
        const box = apParseBox(svg);
        const ratio = box[2] / home[2];
        const next = ratio / factor;
        if (!Number.isFinite(next) || next < 0.02 || next > 4) return;
        const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
        const width = box[2] / factor, height = box[3] / factor;
        apSetBox(svg, [cx - width / 2, cy - height / 2, width, height]);
      }
      function fit() {
        const svg = viewsRef.current.get(current)?.svg;
        if (svg?.dataset.home) svg.setAttribute('viewBox', svg.dataset.home);
      }

      const tabs = [];
      if (project?.loaded) {
        if (project.has_board) tabs.push(['board', t('apBoard')]);
        for (const sheet of project.sheets || []) tabs.push([`sheet${sheet.index}`, t('apSheet', { name: sheet.name })]);
      }
      const empty = initializing ? t('apChecking') : (!project?.loaded ? t('apNoProject') : (!tabs.length ? t('apNoDrawing') : null));
      return h('div', null,
        h('div', { className: 'ap-tabs', role: 'tablist' }, tabs.map(([key, label]) =>
          h('button', { key, type: 'button', role: 'tab', 'aria-selected': key === current, onClick: () => onCurrent(key) }, label))),
        h('div', { className: 'ap-viewer' },
          h('div', { ref: hostRef, style: { position: 'absolute', inset: 0 } }),
          loading && h('div', { className: 'ap-empty' }, t('apLoadingDrawing')),
          error && h('div', { className: 'ap-empty ap-error' },
            h('span', null, t(error)),
            h('button', { type: 'button', onClick: () => { setError(null); setReload(value => value + 1); } }, t('apRefresh'))),
          empty && !loading && !error && h('div', { className: 'ap-empty' }, empty)),
        h('div', { className: 'ap-tools' },
          h('button', { type: 'button', onClick: () => zoom(1.25) }, t('apZoomIn')),
          h('button', { type: 'button', onClick: () => zoom(0.8) }, t('apZoomOut')),
          h('button', { type: 'button', onClick: fit }, t('apFit'))),
        h('p', { className: 'ap-muted ap-small' }, t('apViewerHint')));
    }

    function apAttachPanZoom(svg, { onPick }) {
      let drag = null;
      svg.addEventListener('wheel', event => {
        if (!(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        const box = apParseBox(svg), point = apSvgPoint(svg, event.clientX, event.clientY);
        const home = (svg.dataset.home || svg.getAttribute('viewBox')).split(/\s+/).map(Number);
        const factor = Math.exp(event.deltaY * 0.0015);
        const ratio = box[2] / home[2];
        if (ratio * factor < 0.02 || ratio * factor > 4) return;
        apSetBox(svg, [point.x - (point.x - box[0]) * factor, point.y - (point.y - box[1]) * factor, box[2] * factor, box[3] * factor]);
      }, { passive: false });
      svg.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, box: apParseBox(svg), moved: false, id: event.pointerId };
      });
      svg.addEventListener('pointermove', event => {
        if (!drag || event.pointerId !== drag.id) return;
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        if (!drag.moved) {
          drag.moved = true;
          svg.classList.add('dragging');
          svg.setPointerCapture(event.pointerId);
        }
        const ctm = svg.getScreenCTM();
        const scale = ctm ? Math.hypot(ctm.a, ctm.b) : 1;
        apSetBox(svg, [drag.box[0] - dx / scale, drag.box[1] - dy / scale, drag.box[2], drag.box[3]]);
      });
      const end = event => {
        if (!drag || event.pointerId !== drag.id) return;
        svg.classList.remove('dragging');
        svg.dataset.dragged = drag.moved ? '1' : '';
        drag = null;
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
      svg.addEventListener('dblclick', () => {
        if (svg.dataset.home) svg.setAttribute('viewBox', svg.dataset.home);
      });
      svg.addEventListener('click', event => {
        if (svg.dataset.dragged === '1') { svg.dataset.dragged = ''; return; }
        onPick(event.target);
      });
    }

    function ApProbeList({ t, points, onPick }) {
      if (!Array.isArray(points) || !points.length) return null;
      return h('div', null, points.map(point => h('button', {
        key: point.uid, type: 'button', className: 'ap-item', title: (point.reasons || []).join(t('apListSep')),
        onClick: () => onPick({ uid: point.uid }),
      }, h('span', null, `${point.uid}${point.pin_name ? ` ${point.pin_name}` : ''}`),
      h('span', { className: `ap-chip ${point.accessible ? (point.score >= 60 ? 'ok' : 'warn') : 'bad'}` },
        point.accessible ? t('apScore', { score: point.score }) : t('apNotReachable')))));
    }

    function ApWave({ samples }) {
      const ref = useRef(null);
      useEffect(() => {
        const canvas = ref.current;
        if (!canvas || !Array.isArray(samples)) return;
        const values = samples.filter(Number.isFinite);
        if (!values.length) return;
        const dpr = window.devicePixelRatio || 1;
        const width = canvas.clientWidth || 320, height = canvas.clientHeight || 92;
        canvas.width = width * dpr; canvas.height = height * dpr;
        const context = canvas.getContext('2d');
        if (!context) return;
        context.scale(dpr, dpr);
        const low = Math.min(...values), high = Math.max(...values), span = (high - low) || 1;
        context.strokeStyle = 'rgba(127, 130, 135, .35)';
        context.lineWidth = 1;
        for (let i = 1; i < 4; i++) {
          context.beginPath(); context.moveTo(0, height * i / 4); context.lineTo(width, height * i / 4); context.stroke();
        }
        context.strokeStyle = '#3ecf8e';
        context.lineWidth = 1.3;
        context.beginPath();
        values.forEach((value, index) => {
          const px = index / (values.length - 1 || 1) * width;
          const py = height - 6 - (value - low) / span * (height - 12);
          if (index) context.lineTo(px, py); else context.moveTo(px, py);
        });
        context.stroke();
      }, [samples]);
      return h('canvas', { ref });
    }

    function ApJobResult({ t, result }) {
      if (!result) return null;
      const simulated = result.simulated ? h('div', { className: 'ap-row' }, h('span', { className: 'ap-chip warn' }, t('apSimulated'))) : null;
      if (result.type === 'dc_voltage') {
        return h('div', { className: 'ap-result' }, simulated,
          h('div', { className: 'ap-big' }, apFmtSI(result.value_v, 'V')),
          h('div', { className: 'ap-muted ap-small' },
            `${t('apMin')} ${result.min_v ?? '—'} V · ${t('apMax')} ${result.max_v ?? '—'} V · ${result.samples ?? '—'} ${t('apSamples')}`));
      }
      if (result.type === 'continuity') {
        return h('div', { className: 'ap-result' }, simulated,
          h('div', { className: 'ap-big' }, apFmtSI(result.resistance_ohm, 'Ω')),
          h('div', { className: 'ap-muted ap-small' }, result.connected_to_ground ? t('apConnectedToGround') : t('apNotConnectedToGround')));
      }
      if (result.type === 'frequency') {
        return h('div', { className: 'ap-result' }, simulated,
          h('div', { className: 'ap-big' }, apFmtSI(result.frequency_hz, 'Hz')),
          h('div', { className: 'ap-muted ap-small' }, `${t('apDuty')} ${Number.isFinite(result.duty) ? `${(result.duty * 100).toFixed(1)}%` : '—'}`));
      }
      if (result.type === 'waveform') {
        const stats = result.stats || {};
        return h('div', { className: 'ap-result' }, simulated,
          h(ApWave, { samples: result.samples_v }),
          h('div', { className: 'ap-muted ap-small' },
            `Vpp ${stats.vpp ?? '—'} V · ${t('apMin')} ${stats.min_v ?? '—'} V · ${t('apMax')} ${stats.max_v ?? '—'} V · ${apFmtSI(stats.frequency_hz, 'Hz')}`));
      }
      if (result.type === 'uart') {
        return h('div', { className: 'ap-result' }, simulated,
          h('div', { className: 'ap-muted ap-small' },
            `${result.baud} baud · ${t('apFraming')} ${result.framing_errors} · ${t('apParity')} ${result.parity_errors}`),
          h('pre', null, result.text), h('pre', null, result.bytes_hex));
      }
      if (result.type === 'i2c') {
        return h('div', { className: 'ap-result' }, simulated,
          h('div', { className: 'ap-muted ap-small' }, `SCL ${apFmtSI(result.clock_hz, 'Hz')}`),
          h('table', null, h('tbody', null,
            h('tr', null, [t('apTime'), t('apAddressCol'), t('apRw'), t('apAck'), t('apData')].map(label => h('th', { key: label }, label))),
            (result.transactions || []).map((row, index) => h('tr', { key: index },
              h('td', null, `${Number.isFinite(row.t_s) ? row.t_s.toFixed(4) : '—'} s`), h('td', null, row.address), h('td', null, row.rw),
              h('td', null, row.ack ? 'ACK' : 'NACK'), h('td', null, row.data_hex))))));
      }
      if (result.type === 'spi') {
        return h('div', { className: 'ap-result' }, simulated,
          h('div', { className: 'ap-muted ap-small' }, `${t('apMode')} ${result.mode} · SCK ${apFmtSI(result.clock_hz, 'Hz')}`),
          h('table', null, h('tbody', null,
            h('tr', null, [t('apTime'), t('apMosi'), t('apMiso')].map(label => h('th', { key: label }, label))),
            (result.frames || []).map((row, index) => h('tr', { key: index },
              h('td', null, `${Number.isFinite(row.t_s) ? row.t_s.toFixed(4) : '—'} s`), h('td', null, row.mosi_hex), h('td', null, row.miso_hex))))));
      }
      return h('div', { className: 'ap-result' }, simulated, h('pre', null, JSON.stringify(result, null, 1)));
    }

    function AutoprobeSection({ t, visible, signal }) {
      const addressId = useId();
      const launchId = useId();
      const pathId = useId();
      const searchId = useId();
      const busyRef = useRef('');
      const pendingRef = useRef(null);
      const tRef = useRef(t);
      tRef.current = t;
      const [state, setState] = useState(() => ({
        config: { loading: true, baseUrl: '', paired: false, version: null, addressDraft: null, launch: '',
          error: null, saveError: null, pairError: null, saving: false, pairing: false },
        conn: 'checking', loadError: null,
        project: null, settings: null, catalogue: [], device: null,
        selection: null, selectionSig: '', pinInfo: null,
        jobs: [], jobsSig: '',
        current: null, pathDraft: '', deviceDraft: null,
        mtype: '', channels: {}, params: {},
        plan: null, planError: null,
        busy: '', notice: null, configOpen: true, warningsOpen: false,
      }));
      const [queryState, setQueryState] = useState({ query: '', items: null, loading: false });

      function setBusy(value) {
        busyRef.current = value;
        setState(previous => ({ ...previous, busy: value }));
      }
      function notify(text, kind = 'error') {
        setState(previous => ({ ...previous, notice: { text, kind } }));
      }
      function canOperate() {
        return state.config.paired && state.conn === 'up';
      }
      function actionError(error) {
        const message = apMessage(t, error);
        notify(message);
        const code = String(error?.code || '').toLowerCase();
        if (apOperatorOnly.has(code)) {
          setState(previous => ({
            ...previous,
            config: { ...previous.config, paired: false, pairError: message },
            configOpen: true,
          }));
        }
        if (code === 'setup_changed') void loadAll(false);
      }

      const loadAll = useCallback(async (showSpinner = false) => {
        if (!visible || signal.aborted) return;
        pendingRef.current?.abort();
        const job = new AbortController();
        pendingRef.current = job;
        const combined = AbortSignal.any([signal, job.signal]);
        if (showSpinner) setState(previous => ({ ...previous, conn: 'checking', loadError: null }));
        let config = null;
        try {
          config = apConfigValue(await apRequest('config', combined));
          if (combined.aborted) return;
          setState(previous => ({ ...previous, config: { ...previous.config, ...config, loading: false, error: null } }));
          const [project, settings, catalogue, device, jobs, selection, who] = await Promise.all([
            apRequest('api/project', combined), apRequest('api/settings', combined),
            apRequest('api/measurements', combined), apRequest('api/device', combined),
            apRequest('api/jobs?limit=30', combined), apRequest('api/selection', combined),
            apRequest('api/whoami', combined).catch(() => null),
          ]);
          if (combined.aborted) return;
          const operator = who?.operator !== false;
          const restarted = config.paired && !operator;
          setState(previous => {
            const loadedCatalogue = Array.isArray(catalogue?.measurements) ? catalogue.measurements : [];
            const previousProject = previous.project;
            const projectChanged = !previousProject || previousProject.revision !== project.revision ||
              Boolean(previousProject.loaded) !== Boolean(project.loaded);
            const current = apChooseView(project, projectChanged ? null : previous.current);
            const mtype = loadedCatalogue.some(item => item.type === previous.mtype)
              ? previous.mtype : (loadedCatalogue[0]?.type || '');
            const channels = projectChanged || mtype !== previous.mtype ? {} : { ...previous.channels };
            const selected = selection?.selection || null;
            const spec = loadedCatalogue.find(item => item.type === mtype);
            if (selected?.uid && selected.source === 'ui' && spec?.channels?.length === 1) {
              const role = spec.channels[0].role;
              channels[role] = {
                uid: selected.uid, ref: selected.ref, pin: selected.pin, net: selected.net,
                via: channels[role]?.via || '',
              };
            }
            const params = projectChanged || mtype !== previous.mtype
              ? apParamDefaults(loadedCatalogue.find(item => item.type === mtype)) : previous.params;
            const sideChanged = settings?.side_up !== previous.settings?.side_up;
            const deviceChanged = device?.url !== previous.device?.url;
            const jobsList = Array.isArray(jobs?.jobs) ? jobs.jobs : [];
            const paired = config.paired && operator;
            return {
              ...previous, conn: 'up', loadError: null,
              config: {
                ...previous.config, ...config, paired, loading: false,
                addressDraft: previous.config.addressDraft,
                launch: previous.config.launch,
                saving: false, pairing: false, error: null,
                saveError: null,
                pairError: restarted ? tRef.current('apRestarted') : previous.config.pairError,
              },
              configOpen: paired ? (previous.config.loading ? false : previous.configOpen) : true,
              project, settings, catalogue: loadedCatalogue, device,
              jobs: jobsList, jobsSig: JSON.stringify(jobsList.map(item => [item.id, item.state, item.updated])),
              selection: selected, selectionSig: selected ? JSON.stringify(selected) : '', pinInfo: null,
              current, mtype, channels, params,
              pathDraft: previous.pathDraft || (project.loaded ? project.root || '' : ''),
              plan: projectChanged || sideChanged || deviceChanged ? null : previous.plan,
              planError: projectChanged || sideChanged || deviceChanged ? null : previous.planError,
            };
          });
        } catch (error) {
          if (combined.aborted) return;
          setState(previous => ({
            ...previous, conn: 'down', loadError: apMessage(tRef.current, error),
            config: config ? { ...previous.config, ...config, loading: false } : previous.config,
          }));
        } finally {
          if (pendingRef.current === job) pendingRef.current = null;
        }
      }, [signal, visible]);

      const refresh = useCallback(async () => {
        if (busyRef.current) return;
        setBusy('refresh');
        try { await loadAll(true); } finally { setBusy(''); }
      }, [loadAll]);

      useEffect(() => {
        if (!visible || signal.aborted) return;
        void loadAll(true);
        return () => {
          pendingRef.current?.abort();
          pendingRef.current = null;
        };
      }, [loadAll, signal, visible]);

      useEffect(() => {
        if (!state.notice) return;
        const timer = setTimeout(() => setState(previous => ({ ...previous, notice: null })), 6500);
        return () => clearTimeout(timer);
      }, [state.notice]);

      useEffect(() => {
        if (!visible || signal.aborted) return;
        let stopped = false;
        let running = false;
        let count = 0;
        const timer = setInterval(async () => {
          if (stopped || running || document.hidden) return;
          running = true;
          count += 1;
          try {
            const [jobs, device, selection, configData] = await Promise.all([
              apRequest('api/jobs?limit=30', signal), apRequest('api/device', signal), apRequest('api/selection', signal),
              apRequest('config', signal).then(apConfigValue).catch(() => null),
            ]);
            if (stopped) return;
            setState(previous => {
              const selected = selection?.selection || null;
              const signature = selected ? JSON.stringify(selected) : '';
              const changed = signature !== previous.selectionSig;
              const jobsList = Array.isArray(jobs?.jobs) ? jobs.jobs : previous.jobs;
              const jobsSig = JSON.stringify(jobsList.map(item => [item.id, item.state, item.updated]));
              const deviceChanged = device?.url !== previous.device?.url;
              const becamePaired = Boolean(configData?.paired && !previous.config.paired);
              const becameUnpaired = Boolean(configData && !configData.paired && previous.config.paired);
              const config = configData ? {
                ...previous.config,
                baseUrl: configData.baseUrl,
                paired: configData.paired,
                version: configData.version,
                ...(becamePaired ? { pairError: null } : {}),
              } : previous.config;
              let channels = previous.channels;
              if (changed && selected?.uid && selected.source === 'ui') {
                const spec = previous.catalogue.find(item => item.type === previous.mtype);
                if (spec?.channels?.length === 1) {
                  const role = spec.channels[0].role;
                  channels = {
                    ...previous.channels,
                    [role]: {
                      uid: selected.uid, ref: selected.ref, pin: selected.pin, net: selected.net,
                      via: previous.channels[role]?.via || '',
                    },
                  };
                }
              }
              return {
                ...previous, conn: 'up', device, config,
                configOpen: becamePaired ? false : becameUnpaired ? true : previous.configOpen,
                jobs: jobsSig === previous.jobsSig ? previous.jobs : jobsList, jobsSig,
                selection: signature === previous.selectionSig ? previous.selection : selected,
                selectionSig: signature,
                pinInfo: signature === previous.selectionSig ? previous.pinInfo : null,
                channels,
                ...(deviceChanged ? { plan: null, planError: null } : {}),
              };
            });
            if (count % 4 === 0) {
              const [project, settings, who] = await Promise.all([
                apRequest('api/project', signal), apRequest('api/settings', signal),
                apRequest('api/whoami', signal).catch(() => null),
              ]);
              if (stopped) return;
              const operator = who?.operator !== false;
              setState(previous => {
                if (!operator && previous.config.paired) {
                  return {
                    ...previous,
                    config: { ...previous.config, paired: false, pairError: tRef.current('apRestarted') },
                    configOpen: true,
                  };
                }
                const changed = !previous.project || previous.project.revision !== project.revision;
                const sideChanged = settings?.side_up !== previous.settings?.side_up;
                if (!changed) {
                  return {
                    ...previous, project, settings,
                    ...(sideChanged ? { plan: null, planError: null } : {}),
                  };
                }
                const catalogue = previous.catalogue;
                const mtype = catalogue.some(item => item.type === previous.mtype)
                  ? previous.mtype : (catalogue[0]?.type || '');
                return {
                  ...previous, project, settings,
                  current: apChooseView(project, null), mtype,
                  channels: {}, params: apParamDefaults(catalogue.find(item => item.type === mtype)),
                  selection: null, selectionSig: '', pinInfo: null, plan: null, planError: null,
                };
              });
            }
          } catch (error) {
            if (!stopped && error?.name !== 'AbortError') setState(previous => ({ ...previous, conn: 'down' }));
          } finally {
            running = false;
          }
        }, 2500);
        return () => { stopped = true; clearInterval(timer); };
      }, [signal, visible]);

      useEffect(() => {
        if (!visible || !state.selection) return;
        let stopped = false;
        const controller = new AbortController();
        const combined = AbortSignal.any([signal, controller.signal]);
        const selected = state.selection;
        const signature = state.selectionSig;
        (async () => {
          try {
            let info = null;
            if (selected.ref && selected.pin !== undefined) {
              const query = `api/pin?ref=${encodeURIComponent(selected.ref)}&pin=${encodeURIComponent(selected.pin)}` +
                (selected.uid ? `&uid=${encodeURIComponent(selected.uid)}` : '');
              info = { pin: await apRequest(query, combined) };
            } else if (selected.net && !selected.ref) {
              info = { net: await apRequest(`api/net?name=${encodeURIComponent(selected.net)}&limit=8`, combined) };
            }
            if (!stopped) {
              setState(previous => previous.selectionSig === signature ? { ...previous, pinInfo: info } : previous);
            }
          } catch {
            if (!stopped) setState(previous => previous.selectionSig === signature ? { ...previous, pinInfo: null } : previous);
          }
        })();
        return () => { stopped = true; controller.abort(); };
      }, [state.selectionSig, signal, visible]);

      useEffect(() => {
        if (!visible || !state.project?.loaded) { setQueryState(previous => ({ ...previous, items: null })); return; }
        const query = queryState.query.trim();
        if (!query) { setQueryState(previous => ({ ...previous, items: null, loading: false })); return; }
        let stopped = false;
        const timer = setTimeout(async () => {
          setQueryState(previous => ({ ...previous, loading: true }));
          try {
            const items = await apRequest(`api/search?limit=8&q=${encodeURIComponent(query)}`, signal);
            if (!stopped) setQueryState(previous => ({ ...previous, items, loading: false }));
          } catch {
            if (!stopped) setQueryState(previous => ({ ...previous, items: null, loading: false }));
          }
        }, 180);
        return () => { stopped = true; clearTimeout(timer); };
      }, [queryState.query, signal, state.project?.revision, visible]);

      async function pick(target) {
        if (!state.config.paired) { notify(t('apPairRequired')); return; }
        if (state.conn !== 'up' || busyRef.current) return;
        try {
          const selected = await apRequest('api/select', signal, target);
          if (selected.source === 'ai') {
            setState(previous => ({
              ...previous,
              config: { ...previous.config, paired: false, pairError: t('apRestarted') },
              configOpen: true,
            }));
            notify(t('apRestarted'), 'error');
          }
          setState(previous => {
            const spec = previous.catalogue.find(item => item.type === previous.mtype);
            const channels = { ...previous.channels };
            if (selected.source === 'ui' && selected.uid && spec && spec.channels.length === 1) {
              const role = spec.channels[0].role;
              channels[role] = {
                uid: selected.uid, ref: selected.ref, pin: selected.pin, net: selected.net,
                via: channels[role]?.via || '',
              };
            }
            return {
              ...previous, selection: selected, selectionSig: JSON.stringify(selected), pinInfo: null,
              channels, plan: null, planError: null,
            };
          });
        } catch (error) { notify(apMessage(t, error)); }
      }

      async function openProject(event) {
        event.preventDefault();
        const path = (state.pathDraft || '').trim();
        if (!path || busyRef.current) return;
        setBusy('project');
        try {
          await apRequest('api/project/open', signal, { path });
          await loadAll(false);
          notify(t('apProjectOpened'), 'ok');
        } catch (error) { notify(apMessage(t, error)); }
        finally { setBusy(''); }
      }

      async function saveAddress(event) {
        event.preventDefault();
        const baseUrl = (state.config.addressDraft ?? state.config.baseUrl ?? '').trim();
        if (!baseUrl || baseUrl === state.config.baseUrl || busyRef.current) return;
        setState(previous => ({ ...previous, config: { ...previous.config, saving: true, saveError: null, pairError: null } }));
        try {
          const saved = apConfigValue(await apRequest('config', signal, { baseUrl }, 'PUT'));
          setState(previous => ({
            ...previous,
            config: { ...previous.config, ...saved, loading: false, saving: false, addressDraft: null, saveError: null, pairError: null },
            configOpen: true,
          }));
          notify(t('apSavedNotice'), 'ok');
          void loadAll(false);
        } catch (error) {
          setState(previous => ({
            ...previous,
            config: {
              ...previous.config, saving: false,
              saveError: error?.code === 'BAD_REQUEST' || error?.status === 400 ? t('apAddressBad') : apMessage(t, error),
            },
          }));
        }
      }

      async function pairLaunch(event) {
        event.preventDefault();
        const launch = (state.config.launch || '').trim();
        const address = (state.config.addressDraft ?? state.config.baseUrl ?? '').trim();
        if (!launch || state.config.pairing || busyRef.current) return;
        if (address !== state.config.baseUrl) { notify(t('apAddressFirst')); return; }
        setState(previous => ({ ...previous, config: { ...previous.config, pairing: true, pairError: null } }));
        try {
          const paired = await apRequest('pair', signal, { launch }, 'POST');
          if (paired?.paired !== true) throw { code: 'BAD_RESPONSE', message: '' };
          setState(previous => ({
            ...previous,
            config: {
              ...previous.config, paired: true, version: typeof paired.version === 'string' ? paired.version : null,
              pairing: false, launch: '', pairError: null,
            },
            configOpen: false,
          }));
          notify(t('apPairedNotice'), 'ok');
          await loadAll(false);
        } catch (error) {
          const message = String(error?.code || '').toUpperCase() === 'BAD_LAUNCH'
            ? t('apPairAddress', { address: state.config.baseUrl })
            : apMessage(t, error);
          setState(previous => ({
            ...previous,
            config: { ...previous.config, pairing: false, pairError: message },
          }));
        }
      }

      async function unpair() {
        try {
          await apRequest('unpair', signal, {}, 'POST');
          setState(previous => ({ ...previous, config: { ...previous.config, paired: false, version: null, pairError: null }, configOpen: true }));
        } catch (error) { actionError(error); }
      }

      async function setSideUp(side) {
        if (!canOperate() || busyRef.current || state.settings?.side_up === side) return;
        setBusy('settings');
        try {
          const settings = await apRequest('api/settings', signal, { side_up: side }, 'PUT');
          setState(previous => ({ ...previous, settings, plan: null, planError: null }));
        } catch (error) { actionError(error); }
        finally { setBusy(''); }
      }

      async function setApproval(value) {
        if (!canOperate() || busyRef.current) return;
        setBusy('settings');
        try {
          const settings = await apRequest('api/settings', signal, { require_approval: Boolean(value) }, 'PUT');
          setState(previous => ({ ...previous, settings }));
        } catch (error) { actionError(error); }
        finally { setBusy(''); }
      }

      async function beginDeviceEdit() {
        if (!canOperate() || busyRef.current) return;
        const current = state.device?.url || 'mock';
        if (current === 'mock' && state.device?.state === 'estop') {
          if (!globalThis.confirm(t('apResetPrompt'))) return;
          setBusy('device');
          try {
            const device = await apRequest('api/device/reset', signal, {});
            setState(previous => ({ ...previous, device, deviceDraft: null }));
            notify(t('apResetDone'), 'ok');
          } catch (error) { actionError(error); }
          finally { setBusy(''); }
          return;
        }
        setState(previous => ({ ...previous, deviceDraft: current }));
      }

      async function saveDevice(event) {
        event.preventDefault();
        const url = (state.deviceDraft || '').trim();
        if (!url || busyRef.current) return;
        setBusy('device');
        try {
          const device = await apRequest('api/device', signal, { url }, 'PUT');
          setState(previous => ({ ...previous, device, deviceDraft: null, plan: null, planError: null }));
          notify(t('apDeviceChanged'), 'ok');
        } catch (error) { actionError(error); }
        finally { setBusy(''); }
      }

      async function sendEstop() {
        try {
          const result = await apRequest('api/estop', signal, {});
          setState(previous => ({ ...previous, device: result?.device || (result?.reachable ? result : previous.device) }));
          notify(t('apEstopSent'), 'ok');
        } catch (error) {
          notify(`${t('apEstopUnconfirmed')} ${apMessage(t, error)}`, 'error');
        } finally {
          void loadAll(false);
        }
      }

      function upsertJob(job) {
        if (!job?.id) return;
        setState(previous => {
          const jobs = previous.jobs.filter(item => item.id !== job.id);
          jobs.push(job);
          jobs.sort((a, b) => b.created - a.created);
          const trimmed = jobs.slice(0, 30);
          return { ...previous, jobs: trimmed, jobsSig: JSON.stringify(trimmed.map(item => [item.id, item.state, item.updated])) };
        });
      }

      async function jobAction(job, action) {
        if (busyRef.current) return;
        if (action === 'approve' && !state.config.paired) { notify(t('apPairRequired')); return; }
        const clips = job.plan?.manual_connections || [];
        if (action === 'approve' && clips.length &&
            !globalThis.confirm(t('apManualConfirm', { list: clips.join('\n') }))) return;
        setBusy(`job-${job.id}`);
        try {
          const updated = await apRequest(`api/jobs/${encodeURIComponent(job.id)}/${action}`, signal, {});
          upsertJob(updated);
        } catch (error) {
          actionError(error);
        } finally { setBusy(''); }
      }

      function buildRequest() {
        const spec = state.catalogue.find(item => item.type === state.mtype);
        if (!spec) throw { code: 'no_measurement', message: t('apRequestFailed') };
        const missing = spec.channels.filter(channel => channel.required && !state.channels[channel.role])
          .map(channel => apRoleLabel(t, channel.role, channel.label));
        if (missing.length) throw { code: 'missing_channel', message: t('apMissingChannel', { roles: missing.join(t('apListSep')) }) };
        const channels = spec.channels.filter(channel => state.channels[channel.role]).map(channel => {
          const target = state.channels[channel.role];
          const item = { role: channel.role, uid: target.uid };
          if (target.via) item.via = target.via;
          return item;
        });
        const params = {};
        for (const [name, param] of Object.entries(spec.params || {})) {
          const value = state.params[name];
          if (value === undefined || value === '') continue;
          params[name] = param.type === 'str' ? String(value) : Number(value);
        }
        const expect = { side_up: state.settings?.side_up || 'top' };
        if (state.project?.revision !== undefined) expect.revision = state.project.revision;
        return { measurement: state.mtype, channels, params, expect };
      }

      async function doPlan() {
        if (busyRef.current) return;
        setBusy('plan');
        setState(previous => ({ ...previous, planError: null }));
        try {
          const plan = await apRequest('api/plan', signal, buildRequest());
          setState(previous => ({ ...previous, plan, planError: null }));
        } catch (error) {
          setState(previous => ({
            ...previous, plan: null,
            planError: { message: apMessage(t, error), alternatives: error?.info?.alternatives || [] },
          }));
          if (String(error?.code || '').toLowerCase() === 'setup_changed') void loadAll(false);
        } finally { setBusy(''); }
      }

      async function doRun() {
        if (busyRef.current) return;
        if (!state.config.paired) { notify(t('apPairRequired')); return; }
        setBusy('run');
        try {
          const request = buildRequest();
          const plan = await apRequest('api/plan', signal, request);
          if (plan.device_state === 'unreachable') {
            setState(previous => ({
              ...previous, plan,
              planError: { message: t('apDeviceUnreachableHint'), alternatives: [] },
            }));
            notify(t('apDeviceUnreachableHint'), 'error');
            return;
          }
          const clips = plan.manual_connections || [];
          if (clips.length && !globalThis.confirm(t('apManualConfirm', { list: clips.join('\n') }))) {
            setState(previous => ({ ...previous, plan }));
            return;
          }
          const job = await apRequest('api/jobs', signal, request);
          upsertJob(job);
          setState(previous => ({ ...previous, plan, planError: null }));
          if (job.source === 'ai') {
            setState(previous => ({
              ...previous,
              config: { ...previous.config, paired: false, pairError: t('apRestarted') },
              configOpen: true,
            }));
            notify(t('apRestarted'), 'error');
          } else {
            notify(job.state === 'awaiting_approval' ? t('apJobAwaiting') : t('apJobQueued'), 'ok');
          }
        } catch (error) {
          setState(previous => ({
            ...previous, plan: null,
            planError: { message: apMessage(t, error), alternatives: error?.info?.alternatives || [] },
          }));
          if (String(error?.code || '').toLowerCase() === 'setup_changed') void loadAll(false);
        } finally { setBusy(''); }
      }

      function onMtypeChange(type) {
        const spec = state.catalogue.find(item => item.type === type);
        setState(previous => ({
          ...previous, mtype: type, channels: {}, params: apParamDefaults(spec), plan: null, planError: null,
        }));
      }

      function assign(role) {
        const selected = state.selection;
        if (!selected?.uid) { notify(t('apSelectFirst')); return; }
        if (selected.source === 'ai' && !globalThis.confirm(t('apAiConfirm'))) return;
        setState(previous => ({
          ...previous,
          channels: {
            ...previous.channels,
            [role]: {
              uid: selected.uid, ref: selected.ref, pin: selected.pin, net: selected.net,
              via: previous.channels[role]?.via || '',
            },
          },
          plan: null, planError: null,
        }));
      }

      function clearChannel(role) {
        setState(previous => {
          const channels = { ...previous.channels };
          delete channels[role];
          return { ...previous, channels, plan: null, planError: null };
        });
      }

      function setChannelVia(role, via) {
        setState(previous => previous.channels[role]
          ? { ...previous, channels: { ...previous.channels, [role]: { ...previous.channels[role], via } } }
          : previous);
      }

      function setParam(name, value) {
        setState(previous => ({ ...previous, params: { ...previous.params, [name]: value }, plan: null, planError: null }));
      }

      function renderConfig() {
        const config = state.config;
        const address = config.addressDraft ?? config.baseUrl;
        const dirty = address.trim() !== config.baseUrl;
        return h('section', { className: 'ap-card' },
          h('h3', null, `${t('autoprobeTitle')} · ${t('apSettings')}`,
            h('span', { className: 'ap-row', style: { margin: 0, gap: 6 } },
              state.config.version && h('span', { className: 'ap-muted ap-small' }, `v${state.config.version}`),
              h('span', { className: `ap-chip ${config.paired ? 'ok' : ''}` },
                config.paired ? t('apPaired') : t('apReadOnly')))),
          h('form', { className: 'ap-form', onSubmit: saveAddress },
            h('label', { htmlFor: addressId }, t('apAddress')),
            h('input', {
              id: addressId, className: 'ap-input', type: 'text', value: address, spellCheck: false,
              autoCapitalize: 'none', autoComplete: 'off', dir: 'ltr', maxLength: 128,
              placeholder: 'http://127.0.0.1:8775',
              onChange: event => setState(previous => ({
                ...previous, config: { ...previous.config, addressDraft: event.target.value, saveError: null },
              })),
            }),
            h('small', { className: 'ap-muted' }, t('apAddressHint')),
            h('button', { type: 'submit', className: 'ap-primary', disabled: config.saving || !dirty },
              config.saving ? t('apSaving') : t('apSaveAddress'))),
          config.saveError && h('p', { className: 'ap-note err' }, config.saveError),
          h('form', { className: 'ap-form', onSubmit: pairLaunch },
            h('label', { htmlFor: launchId }, t('apLaunch')),
            h('input', {
              id: launchId, className: 'ap-input', type: 'text', value: config.launch, spellCheck: false,
              autoCapitalize: 'none', autoComplete: 'off', dir: 'ltr', maxLength: 512,
              placeholder: 'http://127.0.0.1:8775/?k=…',
              onChange: event => setState(previous => ({
                ...previous, config: { ...previous.config, launch: event.target.value, pairError: null },
              })),
            }),
            h('small', { className: 'ap-muted' }, t('apPairHint')),
            h('div', { className: 'ap-row', style: { margin: 0 } },
              h('button', {
                type: 'submit', className: 'ap-primary',
                disabled: config.pairing || !config.launch.trim() || dirty,
              }, config.pairing ? t('apPairing') : t('apPair')),
              config.paired && h('button', { type: 'button', onClick: () => void unpair() }, t('apUnpair')))),
          dirty && h('p', { className: 'ap-note' }, t('apAddressFirst')),
          config.pairError && h('p', { className: 'ap-note err' }, config.pairError),
          config.error && h('p', { className: 'ap-note err' }, config.error));
      }

      function renderProject() {
        const project = state.project;
        const settings = state.settings;
        const device = state.device;
        const flying = (device?.probes || []).filter(probe => probe.type === 'flying').length;
        const clips = (device?.probes || []).filter(probe => probe.type !== 'flying').length;
        const deviceState = !device ? t('apDevice')
          : !device.reachable ? t('apDeviceUnreachable')
            : device.state === 'idle' ? t('apDeviceIdle')
              : device.state === 'estop' ? t('apDeviceEstop')
                : device.state === 'busy' ? t('apDeviceBusy') : device.state;
        const deviceChip = !device ? '' : !device.reachable ? 'bad' : device.state === 'idle' ? 'ok' : device.state === 'estop' ? 'bad' : 'warn';
        return h('section', { className: 'ap-card' },
          h('h3', null, t('apProject'), project?.loaded ? h('span', { className: 'ap-chip' }, project.name) : null),
          !project?.loaded && h('p', { className: 'ap-muted' }, state.conn === 'checking' ? t('apChecking') : t('apNoProject')),
          project?.loaded && h('div', null,
            h('p', { className: 'ap-muted ap-small', style: { margin: '0 0 3px' } },
              t('apProjectStats', { components: project.components, nets: project.nets, pads: project.pads })),
            h('p', { className: 'ap-muted ap-small', style: { margin: 0, overflowWrap: 'anywhere' } }, project.root),
            project.warnings?.length
              ? h('details', {
                className: 'ap-disclosure',
                style: { marginTop: 6 },
                open: state.warningsOpen,
                onToggle: event => setState(previous => ({ ...previous, warningsOpen: event.currentTarget.open })),
              },
              h('summary', null, t('apWarnings', { count: project.warnings.length })),
              h('ul', { className: 'ap-list' }, project.warnings.map((warning, index) =>
                h('li', { key: index, className: 'ap-small' }, warning))))
              : null),
          h('div', { className: 'ap-row' },
            h('label', null, t('apSideUp')),
            h('div', { className: 'ap-seg' },
              h('button', {
                type: 'button', 'aria-pressed': settings?.side_up === 'top', disabled: !canOperate() || Boolean(state.busy),
                onClick: () => void setSideUp('top'),
              }, t('apTop')),
              h('button', {
                type: 'button', 'aria-pressed': settings?.side_up === 'bottom', disabled: !canOperate() || Boolean(state.busy),
                onClick: () => void setSideUp('bottom'),
              }, t('apBottom')))),
          h('div', { className: 'ap-row' },
            h('label', null, t('apDevice')),
            state.deviceDraft !== null
              ? h('form', { className: 'ap-inline-form', onSubmit: saveDevice },
                h('input', {
                  className: 'ap-input', type: 'text', value: state.deviceDraft, dir: 'ltr',
                  spellCheck: false, autoComplete: 'off', maxLength: 128,
                  placeholder: 'http://192.168.1.50:8000', 'aria-label': t('apDevice'),
                  onChange: event => setState(previous => ({ ...previous, deviceDraft: event.target.value })),
                }),
                h('button', {
                  type: 'submit', className: 'ap-primary',
                  disabled: state.busy === 'device' || !state.deviceDraft.trim() || !canOperate(),
                }, state.busy === 'device' ? t('apSaving') : t('apSaveDevice')),
                h('button', {
                  type: 'button', onClick: () => setState(previous => ({ ...previous, deviceDraft: null })),
                }, t('apCancel')))
              : h('button', {
                type: 'button', className: 'ap-quiet', disabled: !canOperate() || Boolean(state.busy),
                onClick: () => void beginDeviceEdit(),
              },
              h('span', { className: `ap-chip ${deviceChip}` }, deviceState), ' ',
              device?.reachable
                ? `${device.url === 'mock' ? t('apDeviceMock') : device.url} · ${t('apProbes', { flying, clips })}`
                : t('apDeviceUnreachable'))),
          h('form', { className: 'ap-form', onSubmit: openProject },
            h('label', { htmlFor: pathId }, t('apProject')),
            h('div', { className: 'ap-row', style: { margin: 0 } },
              h('input', {
                id: pathId, className: 'ap-input', type: 'text', value: state.pathDraft,
                placeholder: t('apProjectPath'), spellCheck: false, dir: 'ltr',
                onChange: event => setState(previous => ({ ...previous, pathDraft: event.target.value })),
              }),
              h('button', { type: 'submit', className: 'ap-primary', disabled: state.busy === 'project' || !state.pathDraft.trim() },
                state.busy === 'project' ? t('apOpening') : t('apOpen')))));
      }

      function renderSearch() {
        const items = queryState.items;
        const pickItem = (target) => () => void pick(target);
        return h('section', { className: 'ap-card' },
          h('h3', null, t('apSearchTitle')),
          h('input', {
            id: searchId, className: 'ap-input', type: 'search', value: queryState.query,
            placeholder: t('apSearch'), 'aria-label': t('apSearch'), spellCheck: false,
            disabled: !state.project?.loaded,
            onChange: event => setQueryState(previous => ({ ...previous, query: event.target.value })),
          }),
          queryState.loading && h('p', { className: 'ap-muted ap-small' }, t('apChecking')),
          items && h('div', null,
            items.components?.length ? h('div', null,
              h('div', { className: 'ap-group' }, t('apComponents')),
              h('div', null, items.components.map(component => h('button', {
                key: `c-${component.ref}`, type: 'button', className: 'ap-item', onClick: pickItem({ ref: component.ref }),
              }, h('span', null, component.ref), h('span', { className: 'ap-muted ap-small' }, component.value))))) : null,
            items.nets?.length ? h('div', null,
              h('div', { className: 'ap-group' }, t('apNets')),
              h('div', null, items.nets.map(net => h('button', {
                key: `n-${net.net}`, type: 'button', className: 'ap-item', onClick: pickItem({ net: net.net }),
              }, h('span', null, net.net), h('span', { className: 'ap-muted ap-small' }, t('apPadCount', { count: net.pads })))))) : null,
            items.pins?.length ? h('div', null,
              h('div', { className: 'ap-group' }, t('apPins')),
              h('div', null, items.pins.map(pin => h('button', {
                key: `p-${pin.ref}-${pin.pin}`, type: 'button', className: 'ap-item',
                onClick: pickItem({ ref: pin.ref, pin: pin.pin }),
              }, h('span', null, `${pin.ref}.${pin.pin} ${pin.pin_name}`), h('span', { className: 'ap-muted ap-small' }, pin.net))))) : null,
            !items.components?.length && !items.nets?.length && !items.pins?.length
              && h('p', { className: 'ap-muted ap-small' }, t('apSearchEmpty'))));
      }

      function renderSelection() {
        const selected = state.selection;
        const info = state.pinInfo;
        if (!selected) {
          return h('section', { className: 'ap-card' },
            h('h3', null, t('apSelection')),
            h('p', { className: 'ap-muted' }, t('apSelectionHint')));
        }
        if (info?.net) {
          const net = info.net;
          return h('section', { className: 'ap-card' },
            h('h3', null, t('apSelection')),
            h('div', { className: 'ap-big' }, net.net),
            h('div', { className: 'ap-muted ap-small' },
              `${t('apPadCount', { count: net.pad_count })} · ${apSideLabel(t, net.side_up)}`),
            h('div', { className: 'ap-group' }, t('apAlternatives')),
            h(ApProbeList, { t, points: net.probe_points, onPick: pick }));
        }
        if (selected.pin === undefined) {
          return h('section', { className: 'ap-card' },
            h('h3', null, t('apSelection')),
            h('div', { className: 'ap-big' }, selected.ref || selected.net),
            h('div', { className: 'ap-muted ap-small' }, selected.ref ? t('apComponentHint') : t('apAlternatives')));
        }
        const pin = info?.pin;
        const rating = pin?.rating;
        return h('section', { className: 'ap-card' },
          h('h3', null, t('apSelection')),
          h('div', { className: 'ap-big' }, `${selected.ref}.${selected.pin}${pin?.pin_name ? `  ${pin.pin_name}` : ''}`),
          selected.source === 'ai' && h('div', { className: 'ap-note' }, t('apAiSelection')),
          h('dl', { className: 'ap-kv' },
            h('dt', null, t('apNet')), h('dd', null, pin?.net || selected.net || '—'),
            pin && h('dt', { key: 'coords-k' }, t('apCoordinates')),
            pin && h('dd', { key: 'coords' }, `X ${apNum(pin.x_mm)}  Y ${apNum(pin.y_mm)} mm`),
            pin && h('dt', { key: 'side-k' }, t('apSide')),
            pin && h('dd', { key: 'side' }, apSideLabel(t, pin.side)),
            pin && h('dt', { key: 'pad-k' }, t('apPad')),
            pin && h('dd', { key: 'pad' }, `${pin.size_mm?.[0] ?? '—'} × ${pin.size_mm?.[1] ?? '—'} mm ${pin.shape || ''}`),
            rating && h('dt', { key: 'rating-k' }, t('apProbe')),
            rating && h('dd', { key: 'rating' },
              h('span', { className: `ap-chip ${rating.accessible ? (rating.score >= 60 ? 'ok' : 'warn') : 'bad'}` },
                rating.accessible ? t('apScore', { score: rating.score }) : t('apNotReachable')),
              rating.reasons?.length ? ` ${rating.reasons.join(t('apListSep'))}` : '')),
          pin?.sheets?.length ? h('div', { className: 'ap-row' },
            h('label', null, t('apSchematic')),
            ...pin.sheets.map(index => h('button', {
              key: index, type: 'button', onClick: () => setState(previous => ({ ...previous, current: `sheet${index}` })),
            }, t('apPage', { n: index + 1 })))) : null,
          pin?.alternatives?.length ? h('div', null,
            h('div', { className: 'ap-group' }, t('apAlternatives')),
            h(ApProbeList, { t, points: pin.alternatives, onPick: pick })) : null);
      }

      function renderPlan(plan) {
        return h('div', { className: 'ap-note ok', style: { marginTop: 8 } },
          h('div', { className: 'ap-group' }, t('apPlanTitle')),
          (plan.channels || []).map(channel => h('div', { key: channel.role, className: 'ap-small' },
            `${apRoleLabel(t, channel.role, channel.role)}: ${apViaLabel(t, channel.via)} → ${channel.uid} (${channel.net || '—'}) X ${apNum(channel.x_mm)} Y ${apNum(channel.y_mm)} mm`)),
          plan.manual_connections?.length ? h('div', { className: 'ap-small' },
            `${t('apManual')} ${plan.manual_connections.join(t('apListSep'))}`) : null,
          (plan.warnings || []).map((warning, index) => h('div', { key: index, className: 'ap-small' }, warning)));
      }

      function renderMeasure() {
        const spec = state.catalogue.find(item => item.type === state.mtype);
        const device = state.device;
        const vias = device?.reachable ? [...new Set((device.probes || []).map(probe => probe.id))] : ['probe'];
        const busy = Boolean(state.busy);
        const canPlan = state.conn === 'up' && state.project?.loaded && !busy;
        const canRun = canPlan && state.config.paired;
        return h('section', { className: 'ap-card' },
          h('h3', null, t('apMeasure')),
          h('label', { className: 'ap-row' },
            h('span', null, t('apType')),
            h('select', {
              value: state.mtype, disabled: busy,
              onChange: event => onMtypeChange(event.target.value),
            }, state.catalogue.map(item => h('option', { key: item.type, value: item.type },
              apTypeLabel(t, item.type, item.label))))),
          spec && h('p', { className: 'ap-muted ap-small' }, spec.powered ? t('apPowered') : t('apUnpowered')),
          spec && spec.channels.map(channel => {
            const target = state.channels[channel.role];
            return h('div', { className: 'ap-chan', key: channel.role },
              h('div', { className: 'ap-head' },
                h('span', null, apRoleLabel(t, channel.role, channel.label) + (channel.required ? '' : t('apOptional'))),
                h('span', { className: 'ap-target' }, target ? `${target.uid}  ${target.net || ''}` : t('apUnassigned'))),
              h('div', { className: 'ap-tools' },
                h('button', { type: 'button', disabled: busy || !state.selection?.uid, onClick: () => assign(channel.role) },
                  t('apUseSelection')),
                h('select', {
                  value: target?.via || '', disabled: busy || !target, title: t('apAutoVia'),
                  onChange: event => setChannelVia(channel.role, event.target.value),
                },
                h('option', { value: '' }, t('apAutoVia')),
                vias.map(via => h('option', { key: via, value: via }, apViaLabel(t, via)))),
                h('button', {
                  type: 'button', className: 'ap-quiet', disabled: busy || !target,
                  onClick: () => clearChannel(channel.role),
                }, t('apClear'))));
          }),
          spec && Object.keys(spec.params || {}).length ? h('div', null,
            h('div', { className: 'ap-group' }, t('apParams')),
            Object.entries(spec.params).map(([name, param]) => {
              const value = state.params[name] ?? String(param.default ?? '');
              const field = param.choices
                ? h('select', {
                  value, disabled: busy,
                  onChange: event => setParam(name, event.target.value),
                }, param.choices.map(choice => h('option', { key: String(choice), value: String(choice) }, String(choice))))
                : h('input', {
                  type: 'number', value, step: 'any', min: param.min, max: param.max, disabled: busy,
                  onChange: event => setParam(name, event.target.value),
                });
              return h('label', { className: 'ap-row', key: name },
                h('span', null, apParamLabel(t, name, param.label) + (param.unit ? ` (${param.unit})` : '')),
                field);
            })) : null,
          h('div', { className: 'ap-actions' },
            h('button', { type: 'button', disabled: !canPlan, onClick: () => void doPlan() },
              state.busy === 'plan' ? t('apPlanning') : t('apPlan')),
            h('button', { type: 'button', className: 'ap-primary', disabled: !canRun, onClick: () => void doRun() },
              state.busy === 'run' ? t('apStarting') : t('apRun'))),
          state.plan && renderPlan(state.plan),
          state.planError && h('div', null,
            h('p', { className: 'ap-note err' }, state.planError.message),
            state.planError.alternatives?.length ? h('div', null,
              h('div', { className: 'ap-group' }, t('apAlternatives')),
              h(ApProbeList, { t, points: state.planError.alternatives, onPick: pick })) : null));
      }

      function renderJob(job) {
        const [labelKey, chip] = apStateKeys[job.state] || [null, ''];
        const plan = job.plan || {};
        const spec = state.catalogue.find(item => item.type === plan.measurement);
        const final = apFinal.has(job.state);
        const lastEntry = job.progress?.length ? job.progress[job.progress.length - 1] : null;
        const last = typeof lastEntry?.message === 'string' ? lastEntry.message : '';
        const clips = plan.manual_connections || [];
        return h('div', { className: 'ap-job', key: job.id },
          h('div', { className: 'ap-head' },
            h('strong', null, apTypeLabel(t, plan.measurement, spec?.label || plan.measurement)),
            h('span', null,
              h('span', { className: `ap-chip ${job.source === 'ai' ? 'ai' : ''}` },
                job.source === 'ai' ? t('apSourceAi') : t('apSourceOperator')), ' ',
              h('span', { className: `ap-chip ${chip}` }, labelKey ? t(labelKey) : job.state))),
          h('div', { className: 'ap-targets' },
            (plan.channels || []).map(channel =>
              `${apRoleLabel(t, channel.role, channel.role)}→${channel.uid}${channel.via && channel.via !== 'probe' ? ` (${apViaLabel(t, channel.via)})` : ''}`).join('  ')
            + (job.note ? `  · ${job.note}` : '')),
          job.state === 'awaiting_approval' && h('div', { className: 'ap-note' }, t('apApproveNote')),
          job.state === 'awaiting_approval' && clips.length
            ? h('div', { className: 'ap-note' }, `${t('apManual')} ${clips.join(t('apListSep'))}`) : null,
          job.state === 'awaiting_approval' && (plan.warnings || []).map((warning, index) =>
            h('div', { key: index, className: 'ap-note' }, warning)),
          !final && last ? h('div', { className: 'ap-muted ap-small' }, `${t('apLastProgress')}: ${last}`) : null,
          job.error ? h('div', { className: 'ap-note err' }, job.error.message || job.error.code) : null,
          h(ApJobResult, { t, result: job.result }),
          job.state === 'awaiting_approval' ? h('div', { className: 'ap-actions' },
            h('button', {
              type: 'button', className: 'ap-primary', disabled: !canOperate() || Boolean(state.busy),
              onClick: () => void jobAction(job, 'approve'),
            }, t('apApprove')),
            h('button', {
              type: 'button', disabled: !canOperate() || Boolean(state.busy),
              onClick: () => void jobAction(job, 'reject'),
            }, t('apReject')))
            : !final ? h('div', { className: 'ap-actions' },
              h('button', {
                type: 'button', disabled: Boolean(state.busy),
                onClick: () => void jobAction(job, 'cancel'),
              }, t('apCancel'))) : null);
      }

      function renderJobs() {
        const jobs = [...state.jobs].sort((a, b) => b.created - a.created).slice(0, 20);
        return h('section', { className: 'ap-card' },
          h('h3', null, t('apJobs'), h('span', { className: 'ap-muted ap-small' }, jobs.length ? String(jobs.length) : '')),
          h('label', { className: 'ap-row' },
            h('input', {
              type: 'checkbox', checked: Boolean(state.settings?.require_approval),
              disabled: !canOperate() || Boolean(state.busy),
              onChange: event => void setApproval(event.target.checked),
            }),
            t('apApproval')),
          !jobs.length && h('p', { className: 'ap-muted' }, state.conn === 'checking' ? t('apChecking') : t('apNoJobs')),
          jobs.map(job => renderJob(job)));
      }

      const configVisible = state.configOpen || !state.config.paired;
      return h('div', { className: 'dsh-ap ap-embedded' }, h('style', null, apCss),
        h('div', { className: 'ap-sticky' },
          h('div', { className: 'ap-toolbar' },
            h('div', { className: 'ap-status', role: 'status' },
              h('span', {
                className: 'ap-dot', 'data-state': state.conn === 'up' ? 'up' : state.conn === 'down' ? 'down' : 'checking',
                'aria-hidden': true,
              }),
              h('span', { className: 'ap-muted' }, t('apConnection')),
              h('strong', null, state.conn === 'up' ? t('apConnected') : state.conn === 'down' ? t('apOffline') : t('apChecking')),
              h('span', { className: `ap-chip ${state.config.paired ? 'ai' : ''}` },
                state.config.paired ? t('apOperator') : t('apReadOnly'))),
            h('div', { className: 'ap-row', style: { margin: 0 } },
              h('button', {
                type: 'button', className: 'ap-quiet',
                onClick: () => setState(previous => ({ ...previous, configOpen: !previous.configOpen })),
              }, t('apSettings')),
              h('button', {
                type: 'button', className: 'ap-quiet', 'aria-disabled': Boolean(state.busy),
                onClick: () => void refresh(),
              }, state.busy === 'refresh' ? t('apRefreshing') : t('apRefresh')),
              h('button', { type: 'button', className: 'ap-danger', onClick: () => void sendEstop() }, t('apEstop')))),
          state.notice && h('div', {
            className: `ap-note ${state.notice.kind === 'ok' ? 'ok' : state.notice.kind === 'error' ? 'err' : ''} ap-banner`,
            role: state.notice.kind === 'error' ? 'alert' : 'status',
          }, state.notice.text)),
        state.conn === 'down' && h('div', { className: 'ap-note err ap-banner', role: 'alert' }, state.loadError || t('apUnreachable')),
        !state.config.paired && h('div', { className: 'ap-note ap-banner', role: 'status' }, t('apPairRequired')),
        configVisible && renderConfig(),
        renderProject(),
        h('section', { className: 'ap-card' },
          h('h3', null, t('apBoard')),
          h(ApViewer, {
            key: state.project?.revision ?? 'none', t, project: state.project, sideUp: state.settings?.side_up || 'top',
            current: state.current, onCurrent: value => setState(previous => ({ ...previous, current: value })),
            selection: state.selection, canPick: canOperate(), onPick: pick,
            onNotice: text => notify(text),
            initializing: state.conn === 'checking' && !state.project?.loaded,
          })),
        renderSearch(),
        renderSelection(),
        renderMeasure(),
        renderJobs());
    }

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs'],
      apply(ctx) {
        const t = ctx.locale.bind(locale);
        ctx.effect(() => ctx.locale.register(locale, { en, zh }), 'dsh-pi5: dictionaries');
        ctx.effect(() => ctx.slots.inject(bodySlot, () => ctx.slots.register({ name: bodySlot, key: id, locale }, PiPanel)),
          'dsh-pi5: right sidebar body');
        ctx.effect(() => ctx.slots.inject(titleSlot, () => ctx.slots.register({ name: titleSlot, key: id, locale }, Title)),
          'dsh-pi5: right sidebar title');
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id, kind, title: () => t('title'),
          guide: [{ id: kind, order: 70, title: () => t('title'), description: () => t('guide'), icon: BoardIcon }],
        }), 'dsh-pi5: right sidebar tab');
      },
    };
  },
});
