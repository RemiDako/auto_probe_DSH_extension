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
      title: 'Raspberry Pi 5', guide: 'View device status and control the LED',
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
    };
    const zh = {
      title: '树莓派 5', guide: '查看设备状态并控制 LED',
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

    async function request(path, signal, body) {
      const headers = { 'X-DSH-Pi': '1', Accept: 'application/json' };
      const options = { method: 'GET', headers, cache: 'no-store', credentials: 'same-origin',
        mode: 'same-origin', redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) };
      if (body !== undefined) {
        options.method = 'PUT';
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
      if (!response.ok || typeof data?.code === 'string') throw { code: data?.code, status: response.status };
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
          !sharedError && notice(ledError)));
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
