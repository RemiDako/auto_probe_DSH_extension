# DSH × 树莓派 5 / 飞针调试

在 DSH 原生右侧栏查看树莓派的主机名、型号、运行时长和 LED 状态；在 Pi 端明确允许写入后，可在侧栏开关 LED。Agent 通过官方 Python MCP SDK 提供的两个**只读**工具查询同一台树莓派。现有左侧会话栏不受影响。

同一个「树莓派 5」面板还包含 **autoprobe 飞针调试区域**：显示 KiCad 版图和原理图，点击焊盘/引脚选择测量点，预览并下发测量任务，查看结果、批准 AI 任务和急停。它通过 DSH Host 的同源固定路由访问本机 `127.0.0.1:8775` 上的 autoprobe，不把 autoprobe 页面塞进 iframe。

```text
DSH 右侧栏 → DSH Host 同源代理 ──┬─→ PC FastAPI (127.0.0.1:8765) → HTTP / Wi-Fi 局域网 → Pi HTTP API (WLAN IPv4:8766)
                                  └─→ 本机 autoprobe (127.0.0.1:8775) → 设备（默认内置模拟设备）

DSH Agent → Python MCP (stdio) ────┘
```

启用插件时，DSH 自动启动本机 PC FastAPI，并注册 Python MCP；停用插件时一并卸载。两个 PC 进程默认使用项目根目录的 Python 虚拟环境。**只有 PC FastAPI 直连 Pi**；MCP 仍通过 `stdio` 与 DSH 通信，并通过本机 FastAPI 调用固定的只读接口。Pi 端不安装 MCP SDK。插件默认还会尝试启动本机 autoprobe 并自动配对；如果已经有 autoprobe 在运行，或关闭了自动启动，再按第 6 节手动启动。

## 1. 准备可信 Wi-Fi 局域网

1. 将 PC 与 Pi 接入同一个受信任的局域网。不要使用公共或共享访客 Wi-Fi；启用了无线客户端隔离的网络不支持这条直连链路。不要为了联调关闭公共网络的隔离策略。
2. 在 Pi 上运行 `ip -br -4 addr`，记录 Wi-Fi 接口（常见名称 `wlan0`）上实际分配的 IPv4 地址，不要使用有线、VPN 或回环接口的地址。在 Windows 上运行 `ipconfig`，确认 PC 用于访问 Pi 的局域网 IPv4 地址。建议在路由器上为 Pi 的 Wi-Fi 网卡设置 **DHCP 地址保留**；若按 PC 源 IP 限制访问，也为 PC 保留地址。
3. Pi API 不要求应用口令。使用仅 PC 能访问 Pi API 的隔离网段，或在 Pi／网络防火墙上把 **TCP 8766 的入站流量限制为 PC 的 IPv4 源地址**，拒绝其他客户端。确认路由器未向外网端口转发，也不要通过代理、VPN 或共享网络把接口暴露给其他设备。能够访问该端口的客户端可以读取状态；若显式启用了 LED 写入，也能修改 LED。DSH 页面原有登录保护不覆盖直接访问 Pi API 的请求。

## 2. Pi：启动 HTTP 服务

复制 `bridge/` 到 Pi 项目目录，在**包含该目录的上一级**运行。推荐 Python 3.12，也可使用 Raspberry Pi OS Trixie 自带的 Python 3.13。

```bash
# 缺少 venv 时先安装 python3-venv。
python3 -m venv .venv
.venv/bin/python -m pip install -r bridge/requirements-pi.txt
.venv/bin/python -m bridge.pi_wifi
```

启动程序会从已启用的 Wi-Fi 接口自动选择私有 IPv4，并打印监听地址，无需输入 IP。不会绑定 `0.0.0.0`，也不会回退到有线网卡。若有多个 Wi-Fi 接口，可用 `--interface wlan0` 指定接口名；如果该接口有多个私有 IPv4，程序会停止而不是猜测。若 DHCP 改变地址，重启 Pi 服务，并在 DSH 侧栏保存新地址。PC FastAPI 仍只监听 `127.0.0.1`。

**LED 默认不可写，默认不会改变物理灯的状态。** 先完成只读联调。要测试按钮，可在 Pi API 启动前设置 `BRIDGE_LED_MODE=mock` 和 `BRIDGE_LED_ALLOW_WRITE=true`，它只改变进程内状态。若接真实指示灯，设置 `BRIDGE_LED_MODE=sysfs`、`BRIDGE_LED_PATH=/sys/class/leds/<实际名称>/brightness`；确认该 LED 可用于本项目，不要随意改电源或系统状态灯。只有在限制网络访问、为目标 LED 配置手动触发（`none`）以及为服务用户配置最小写权限后，再设置 `BRIDGE_LED_ALLOW_WRITE=true` 并重启服务。不要为了写 LED 用 root 运行整套 API。

## 3. Windows PC：由 DSH 自动启动 PC FastAPI

将项目复制到其他 PC 时，在项目根目录用实际 Python 解释器重建虚拟环境，不要复制 `.venv`：

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r bridge/requirements-pc.txt
```

打开 DSH 的 **右侧栏 → 树莓派 5 → Wi-Fi 地址**。默认值为 `http://10.10.103.50:8766`；`/22` 是掩码，不写进 URL。地址变动时在这里填写 `http://<Pi WLAN IPv4>:<端口>` 并保存，无需设置环境变量或重启 DSH。保存到当前 DSH profile 后，插件会重载 FastAPI 和 MCP。Pi 地址仅接受私有 IPv4；保存成功不代表设备可达。

启用插件后，不要再手动启动另一个 FastAPI。若旧版本手动进程还占用 `8765`，从原终端停止它；也可以在启动 DSH 前将 `BRIDGE_PC_PORT` 设为空闲端口，并使用对应端口检查。插件不会接管或终止其他服务。

```powershell
curl.exe --fail --show-error --max-time 5 http://127.0.0.1:8765/health
curl.exe --show-error --include --max-time 12 http://127.0.0.1:8765/api/v1/status
```

- 本机 `/health` 成功仅表示 PC FastAPI 在运行，不代表 Pi 已配置或可达。
- 设备请求返回 `424` 时，检查侧栏保存的 Wi-Fi 地址和桥接配置。
- 如果代理设备接口返回 `504`，检查 Pi 服务是否监听 Wi-Fi 地址、防火墙规则以及两端是否可互通。
- `BRIDGE_WORKSPACE` / `BRIDGE_MCP_PYTHON` 只在需要覆盖默认项目路径或两个 PC 进程的解释器时设置。`BRIDGE_TIMEOUT_SECONDS` 默认 3 秒，建议不大于 10 秒，因为 Host 和 MCP 还有外层超时。

## 4. 打开侧栏和验证 Agent

本机已将插件包安装到桌面 profile。其他 profile / PC 在 **设置 → 插件 → 添加插件** 选择本项目的 `dsh-plugin` 目录，不要选择项目根目录。该本地安装链接项目目录，不要在使用中移动或删除它。

1. 打开一个 DSH 会话 → 从会话右上角打开右侧栏 → 在 **开始**（工具指南）页选择 **树莓派 5**。如果当前没有打开 **开始**，使用 **+（新标签页）**。面板会自动读取一次，之后可按 **刷新**。
2. **PC 连接桥**只表示本机 FastAPI 可以响应。Pi 离线或上游未配置时，设备卡会另外报错。
3. 在新会话中说：“请用 `mcp__pi5__get_status` 读取树莓派的型号和运行时长，再用 `mcp__pi5__get_led` 查询 LED 状态。” Agent 不具备本插件的写工具。在 DSH 的 MCP 设置中可查看 `pi5` 的连接状态。DSH 与本机 MCP 的连接不代表实体 Pi 已经在线。
4. LED 无法点击时检查模式和权限。切换后仅在收到设备确认时更新状态；如果请求失败，先刷新确认实际状态，不要假设未执行。
5. 飞针调试：面板下半部分的 **飞针调试** 区域取代了原来的 PCB 焊盘导入。插件默认会自动启动 autoprobe 并配对；如果已有 autoprobe 实例或关闭了自动启动，按第 6 节手动启动并粘贴启动链接。配对后即可打开工程、点焊盘、预览计划、下发任务和批准 AI 任务。

## 5. 通信测试与接口

将新版 [Python 后端](<bridge/>) 同步到 Pi 后，重启 Pi 的 `bridge.pi_wifi` 服务。在右侧栏的 **树莓派 5** 面板点击 **发送测试**，成功时显示 Pi HTTP 接口实际返回的 `PI_PONG`。这条请求经过 DSH Host、PC FastAPI 和 Wi-Fi，不执行系统命令，也不修改 LED。

| API | 功能 |
| --- | --- |
| `GET /health` | 对应进程存活，不要求口令；PC 端不会探测 Pi |
| `GET /api/v1/ping` | 设备通信测试，返回 `{"value":"PI_PONG"}` |
| `GET /api/v1/status` | `{hostname, model, uptime_seconds}` |
| `GET /api/v1/led` | `{available, writable, on}`，不可用时 `on` 是 `null` |
| `PUT /api/v1/led` | 仅接受 `{"on": true}` / `{"on": false}`，返回确认后的 LED 状态 |

新增 API 时，先在 [models.py](<bridge/models.py>) 定义请求和响应模型，再在 [pi_api.py](<bridge/pi_api.py>) 注册路由，并在 [pi_client.py](<bridge/pi_client.py>) 增加对应的客户端方法。在 [pc_api.py](<bridge/pc_api.py>) 注册需要代理的接口；提供给 Agent 时，在 [mcp_server.py](<bridge/mcp_server.py>) 新增调用 PC FastAPI 的只读 `@server.tool()`；提供给侧栏时，更新 [Host 代理](<dsh-plugin/index.js>) 的固定路由和 [Client 面板](<dsh-plugin/client.js>)。不新增任意 URL 转发、命令执行或文件路径参数；对新写操作单独设计最小权限、失败确认与审计。

```powershell
.\.venv\Scripts\python.exe -m pip install -r bridge/requirements-test.txt
.\.venv\Scripts\python.exe -B -m pytest bridge/tests -q -p no:cacheprovider
node --check dsh-plugin/index.js
node --check dsh-plugin/client.js
node --check dsh-plugin/autoprobe.js
node dsh-plugin/tests/autoprobe.test.mjs
node dsh-plugin/tests/autostart.test.mjs
node dsh-plugin/tests/pad-relay.test.mjs
node dsh-plugin/tests/client-render.test.mjs
```

本机测试使用模拟 Pi。真实 WLAN 连通性需使用本节之前的 PC 与 Pi 检查步骤单独验证。

## 6. 面板里的飞针调试（autoprobe）

飞针调试区域内嵌在同一个「树莓派 5」面板里，取代了原来的 PCB 焊盘导入组件。它没有用 iframe 载入 autoprobe 的网页，而是用同一套 HTTP 接口和服务器渲染的 SVG，在侧栏里重新实现了原网页的主要内容：版图/原理图切换、点焊盘/引脚选中、搜索、下针评分、测量计划与任务、结果展示、急停。主机侧复用 `/dsh-pi` 路由命名空间、请求校验和配置保存机制，代理路径为 `/dsh-pi/autoprobe/...`。

坐标联动：手动选中焊盘/网络，或 AI 调用 autoprobe `/api/select`、创建测量任务时，Host 会读取当前 selection，解析出实际焊盘和毫米坐标，经 PC FastAPI 的 `POST /api/v1/pcb/pad-selection` 转发给 Pi；大约每秒检查一次，发送失败会重试，按 pad_id + 坐标去重。Pi 只做无状态回执，不执行运动；真正下针仍由 autoprobe 的任务和操作者批准控制。

### 自动启动与手动启动

`auto_probe/` 是独立的上游仓库，不是本仓库的一部分；请把它单独放在与 `dsh-plugin/` 同级的位置，并在其中创建 `.venv`。

插件启用时，DSH Host 默认会尝试启动本机 autoprobe：从与 `dsh-plugin/` 同级的 `auto_probe/` 目录，用 `auto_probe/.venv` 里的 Python 运行：

```text
python -B -m autoprobe --host 127.0.0.1 --port 8775 --no-browser --device http://127.0.0.1:8765
```

启动后 Host 读取 autoprobe 打印的带 `?k=` 的链接并自动配对，所以侧栏通常直接显示为已配对，不需要粘贴链接。默认不打开工程；在面板的「工程」里填路径打开，或配置 `autoprobeProject` 指定默认工程。

`autoprobeDevice` 现在指向本机 PC FastAPI 的 `http://127.0.0.1:8765`。PC FastAPI 新增了 autoprobe-device/1 的 `/status`、`/jobs`、`/jobs/{id}`、`/jobs/{id}/cancel`、`/estop`、`/reset` 路由，并把这些请求转发到 Pi FastAPI 的同一组根路由。Pi FastAPI 目前只记录任务里的目标坐标，然后返回 `done` 和 `simulated: true` 的结果；它**不会驱动运动机构**。等 Pi 端接上真实运动控制后，只需替换 Pi 的 device 实现，PC 和 autoprobe 的路径不变。PC 代理由连接被拒绝/连接超时会短暂重试；侧栏在设备已知不可达时会停止在计划阶段并提示，不会创建注定失败的任务。

如果 `127.0.0.1:8775` 上已经有 autoprobe 在运行，Host 不会重复启动，也不会去猜它的启动链接；这时在「连接设置」里粘贴那个实例的启动链接并配对。如果自动启动被关闭、`auto_probe`/venv 不在默认位置，或启动失败，也可以手动运行：

```powershell
cd D:\Doc\hackthon\auto_probe
.\.venv\Scripts\python.exe -m autoprobe --port 8775 --device http://127.0.0.1:8765 D:\boards\demo
```

手动启动时 PC FastAPI 必须已经由插件启动；如果只想做模拟，把 `--device` 改成 `mock`。

终端会打印：

```text
操作界面（只有这条带密钥的链接能打开，每次启动都会变）：
  http://127.0.0.1:8775/?k=...
```

自动启动相关配置在插件 entry 的 `config` 里（都可省略，使用默认值）：

```yaml
autoprobeBaseUrl: 'http://127.0.0.1:8775'
autoprobeAutoStart: true
autoprobeDevice: 'http://127.0.0.1:8765'   # PC FastAPI 的 device 代理；需要模拟时改回 mock
# autoprobeProject: D:\boards\demo
# autoprobeRoot: D:\Doc\hackthon\auto_probe
# autoprobePython: D:\Doc\hackthon\auto_probe\.venv\Scripts\python.exe
# autoprobeStartupTimeoutMs: 30000
```

`autoprobeAutoStart: false` 可完全关闭自动启动；关闭后按上面的手动命令运行并粘贴启动链接。

如果修改了 `BRIDGE_PC_PORT`，`autoprobeDevice` 也要指向同一个端口。已经安装的 profile 里如果还是 `autoprobeDevice: mock`，需要同步改成 `http://127.0.0.1:<PC FastAPI 端口>`（默认 `8765`）并重启 DSH；否则 autoprobe 仍会用模拟设备。

### 在侧栏连接和配对

1. 打开 DSH 会话 → 右侧栏 → 选择 **树莓派 5**；飞针调试区域在面板下半部分。如果当前没有打开 **开始**，使用 **+（新标签页）**。
2. 飞针调试区域里的「连接设置」地址默认是 `http://127.0.0.1:8775`；如果换了端口，改地址并保存。保存会重载插件，随后按新地址重新自动启动/配对。
3. 正常情况下自动配对完成，不需要操作；如果没有自动配对（已有实例、关闭自动启动或启动失败），把该实例终端里带 `?k=` 的启动链接粘贴到「启动链接」，点「配对」。
4. 配对之前飞针调试区域是只读的：能看工程、版图和任务，但不能选点、开始测量或批准 AI 任务。配对后，该区域以操作者身份调用 autoprobe；浏览器端拿不到配对令牌，令牌只存在于 DSH 主机进程内。

autoprobe 每次重启都会换启动链接；旧令牌失效后，面板会在下一次检查（最多 10 秒）或需要操作者权限的请求失败时退回只读，并提示重新配对。地址变更同样会清除已配对状态。插件启动的 autoprobe 会在插件停用、DSH 退出或插件配置重载时一并结束；不要在测量任务执行中保存地址、停用插件或重载 DSH。

### 面板里能做什么

- **工程**：填目录或 `.kicad_pro`/`.kicad_pcb` 路径打开；显示器件/网络/焊盘数量、工程警告。
- **版图/原理图**：标签页切换；Ctrl+滚轮缩放、拖动平移、双击复位；点击焊盘或引脚选中，AI 标出的引脚会显示提示，不会自动变成测量点。
- **搜索**：按位号、网络名、引脚名搜索，点结果直接选中。
- **当前选中**：网络、坐标、所在面、焊盘尺寸、下针评分和原因，同一网络上其他可下针点；可直接跳到对应原理图页。
- **测量**：选测量类型（直流电压、波形、频率、通断、UART、I2C、SPI），给通道选测量点，指定飞针/固定夹，改参数；「预览计划」不动设备，「开始测量」才下发。需要人工接夹子时会先确认。
- **任务**：等待批准、执行中、完成/失败/取消的任务；AI 发起的任务显示「AI」，默认需要操作者批准（可在任务区关掉这个开关）；结果按类型显示电压/电阻/频率、波形、串口文本、I2C/SPI 表格；模拟设备的结果会标注「模拟数据」。
- **设备与急停**：设备状态、飞针/夹子数量、修改设备地址、模拟设备急停复位；飞针调试工具栏的「急停」在滚动该区域时吸顶显示。
- **板面与审批**：切换顶面/底面，切换「AI 发起的任务需要我确认」。
- 任务、选中和设备状态每 2.5 秒刷新一次；工程 revision 每 10 秒检查一次。

### 权限与边界

- 主机只接受本机回环地址（`127.0.0.1`、`localhost`、`[::1]`），只转发 [autoprobe.js](<dsh-plugin/autoprobe.js>) 里固定列出的接口；没有任意 URL 转发或命令执行。唯一接受文件路径的是 autoprobe 自己的 `project/open`（用于打开工程）。
- 配对通过一次性启动链接换取令牌；令牌不写盘、不回传浏览器、不写日志。DSH 页面本身必须保持可信，否则能打开侧栏的人也能配对。
- 「批准执行」、改设备地址、翻面、改审批开关只在配对后可用；取消任务和急停不受配对限制。打开工程也不要求配对，但它会改变上位机状态：还在等待确认的任务会按 autoprobe 的规则作废。
- autoprobe 的测量安全规则仍在上位机里：设备是否可写、任务是否需要确认、工程/板面/设备切换是否作废旧任务，都由 autoprobe 判断，侧栏只是调用它的接口。
