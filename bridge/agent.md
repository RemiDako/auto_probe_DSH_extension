# Agent 指南：bridge

## 这个目录是什么

`bridge/` 是 DSH 树莓派 5 插件的 Python 后端。它负责把侧栏和 Agent 的请求送到 Pi，不包含界面代码。

```text
DSH 侧栏 → DSH Host 同源代理 ─────┐
                                  ├→ PC FastAPI（127.0.0.1:8765）→ Wi-Fi 局域网 → Pi HTTP API（WLAN IPv4:8766）
DSH Agent → stdio → Python MCP ───┘
```

只有 PC FastAPI 直接访问 Pi；不要让 MCP 绕过它，也不要让浏览器直连 Pi。Pi 不运行 MCP，只运行 HTTP 服务。当前方案使用 Wi-Fi，不需要 USB/RNDIS。

飞针调试区域是另一条链路：DSH 侧栏 → `/dsh-pi/autoprobe` → PC 上的 autoprobe（默认 `127.0.0.1:8775`）。autoprobe 的设备地址现在指向 PC FastAPI（`http://127.0.0.1:8765`），PC FastAPI 再把 autoprobe-device/1 的根路由转发到 Pi FastAPI 的同一进程/端口；它不经过 Pi bridge 的 `/api/v1/...` 路由。

## 从哪里入手

| 文件 | 职责 |
| --- | --- |
| [pi_wifi.py](<pi_wifi.py>) | Pi 启动入口。自动发现已启用的 Wi-Fi 接口及其私有 IPv4，只绑定所选地址的 TCP `8766`，不会回退到有线网卡或 `0.0.0.0`。 |
| [pi_api.py](<pi_api.py>) | Pi 端 HTTP 路由，读取设备状态并按配置控制 LED；同一个 FastAPI 进程也挂载 autoprobe-device/1 根路由（当前只记录目标坐标）。 |
| [pc_api.py](<pc_api.py>) | PC 回环 HTTP 服务；统一向 Pi 转发固定 bridge 路由，并代理 autoprobe-device/1 到 Pi 的同一组根路由。 |
| [device_api.py](<device_api.py>)、[device_client.py](<device_client.py>) | Pi 端无运动设备协议 stub（接收任务、校验并记录目标坐标）；PC 端对应的协议代理客户端。 |
| [pi_client.py](<pi_client.py>) | PC 到 Pi 的 HTTP 客户端：固定路径、请求超时、响应大小与模型校验。 |
| [mcp_server.py](<mcp_server.py>) | 官方 Python MCP SDK 的 stdio 服务；只调用 PC FastAPI 的读取接口。DSH 只读工具为 `mcp__pi5__get_status`、`mcp__pi5__get_led` 和 `mcp__pi5__ping`。 |
| [settings.py](<settings.py>)、[models.py](<models.py>)、[http_api.py](<http_api.py>) | 运行配置、共享 HTTP 路径和数据契约、公共 FastAPI 初始化。 |
| [DSH Host](<../dsh-plugin/index.js>)、[侧栏](<../dsh-plugin/client.js>) | 位于本目录外，负责子进程生命周期、同源代理、编辑设备地址，以及内嵌的飞针调试区域（autoprobe 走 `/dsh-pi/autoprobe`）。原来的 PCB 焊盘导入组件已移除；`dsh-plugin/pcb.js`、`zip.js`、`sqlite.js` 解析文件仍保留，但不再被导入或打包。 |

## 如何运行

命令均从**包含 `bridge/` 的项目根目录**执行。PC 与 Pi 各自创建虚拟环境，不要跨机器复制 `.venv`。

**Pi（Raspberry Pi OS）：**

前置条件：Python 3.12 或更高、`python3-venv`、已连接可信 Wi-Fi。先在 Pi 上执行 `ip -br -4 addr`，记下 Wi-Fi 接口（通常 `wlan0`）的私有 IPv4 地址；下面的 `<pi-wlan-ip>` 都替换成它。命令均从**包含 `bridge/` 的项目根目录**执行，不要进入 `bridge/` 里面执行。

1. 安装（每台 Pi 只做一次；重建 venv 或 requirements 变化后重做）：

```bash
sudo apt update
sudo apt install -y python3-venv curl
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r bridge/requirements-pi.txt
```

2. 前台启动：

```bash
.venv/bin/python -m bridge.pi_wifi
# 有多个 Wi-Fi 接口时，用实际接口名指定：
.venv/bin/python -m bridge.pi_wifi --interface wlan0
```

启动成功后终端会打印监听地址（后面还有 uvicorn 的启动日志），例如：

```text
Pi HTTP API on wlan0: http://192.168.1.50:8766
```

程序只绑定这个 Wi-Fi IPv4 的 TCP `8766`，不会绑定 `0.0.0.0`，也不会回退到有线网卡。若提示没有私有 IPv4、接口不唯一或绑定失败，先修 Wi-Fi 和地址，不要通过改成 `0.0.0.0` 绕过。

3. 验证（先在 Pi 本机，再从 PC）：

```bash
# Pi 本机
curl -fsS http://<pi-wlan-ip>:8766/health
curl -fsS http://<pi-wlan-ip>:8766/api/v1/status
```

```powershell
# Windows PC
curl.exe --fail --show-error --max-time 5 http://<pi-wlan-ip>:8766/health
curl.exe --fail --show-error --max-time 5 http://<pi-wlan-ip>:8766/api/v1/status
```

`/health` 只说明 Pi HTTP 进程在跑；`/api/v1/status` 成功才说明接口和模型都正常。PC 连不上时依次检查：Pi 服务日志、PC 与 Pi 是否在同一可信 Wi-Fi、Pi 地址是否被 DHCP 改掉、Pi/路由器防火墙是否放行 TCP `8766`。

4. LED（默认关闭，不会碰实体灯）：

```bash
# 只用进程内模拟，联调侧栏按钮
BRIDGE_LED_MODE=mock BRIDGE_LED_ALLOW_WRITE=true \
  .venv/bin/python -m bridge.pi_wifi --interface wlan0

# 真实指示灯：先确认该 LED 可用于本项目，并把它设为手动触发
export BRIDGE_LED_MODE=sysfs
export BRIDGE_LED_PATH=/sys/class/leds/<led-name>/brightness
export BRIDGE_LED_ALLOW_WRITE=true
.venv/bin/python -m bridge.pi_wifi --interface wlan0
```

运行服务的用户需要对 `/sys/class/leds/<led-name>/brightness` 有写权限，不要让整个 API 用 root 跑。改 LED 前先确认它不是电源灯或系统状态灯；不能写就保持 `BRIDGE_LED_MODE=disabled`。`BRIDGE_LED_ALLOW_WRITE=true` 只和 `sysfs`/`mock` 一起使用。

5. 开机自启（systemd，推荐）：

把下面的 `<pi-user>`、`<project-root>`、`<led-name>` 换成实际值。`WorkingDirectory` 必须是 `bridge/` 的上一级目录；`ExecStart` 用该 venv 的绝对路径。

```ini
# /etc/systemd/system/dsh-pi-bridge.service
[Unit]
Description=DSH Pi 5 bridge HTTP API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=<pi-user>
WorkingDirectory=/home/<pi-user>/<project-root>
Environment=BRIDGE_LED_MODE=disabled
# 需要真实 LED 时取消注释并填实际路径：
# Environment=BRIDGE_LED_MODE=sysfs
# Environment=BRIDGE_LED_PATH=/sys/class/leds/<led-name>/brightness
# Environment=BRIDGE_LED_ALLOW_WRITE=true
ExecStart=/home/<pi-user>/<project-root>/.venv/bin/python -m bridge.pi_wifi --interface wlan0
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now dsh-pi-bridge
sudo systemctl status dsh-pi-bridge --no-pager
sudo journalctl -u dsh-pi-bridge -n 50 --no-pager
```

只有一个 Wi-Fi 接口时可以去掉 `--interface wlan0`。DHCP 改了 Pi 地址后：重启服务，然后在 DSH 侧栏保存新的地址。只更新 Python 代码时，把新的 `bridge/` 同步到 Pi 后重启服务即可；`requirements-pi.txt` 有变化才需要重新 `pip install`。

6. 网络边界：

Pi API 没有应用口令。把 TCP `8766` 限制为只允许 PC 的 IPv4 访问（例如 `ufw allow from <pc-ip> to any port 8766 proto tcp`），不要做端口转发，也不要把服务暴露到公网或访客 Wi-Fi。PC 上的 FastAPI 仍只监听 `127.0.0.1`。

插件不会自动启动 Pi 端服务；PC FastAPI、MCP 和（默认）autoprobe 由插件管理。飞针调试区域在插件启用时会尝试启动本机 autoprobe 并自动配对；它和 Pi 端 `bridge.pi_wifi` 是两个独立服务。

**PC（Windows）：**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r bridge/requirements-pc.txt
```

安装并启用 DSH 插件后，插件自动启动本机 FastAPI 和 MCP；停用时一并卸载。正常使用不要手动起第二套进程。Pi 地址在 **DSH 右侧栏 → 树莓派 5 → Wi-Fi 地址** 查看和保存，默认 `http://10.10.103.50:8766`，URL 不含 `/22`。插件将保存值作为 `BRIDGE_PI_BASE_URL` 传给 PC FastAPI；用户不用手动设置变量。只有脱离插件调试 PC FastAPI 时，才需要自行向进程提供上游地址；那时入口是 `python -m bridge.pc_api`。

**PC 飞针上位机（飞针调试区域默认自动启动）：**

插件启用时，DSH Host 会从与 `dsh-plugin/` 同级的 `auto_probe/` 目录尝试启动：

```text
python -B -m autoprobe --host 127.0.0.1 --port 8775 --no-browser --device http://127.0.0.1:8765
```

Host 会读取 autoprobe 打印的带 `?k=` 的启动链接并自动配对，正常情况下不需要手动粘贴。**用 8775**，避免和 Pi bridge 的 PC FastAPI `8765` 冲突。若 `8775` 上已经有 autoprobe 在运行，Host 不会重复启动，也不会猜它的链接；这时在飞针调试的「连接设置」里粘贴那个实例的启动链接并配对。

`autoprobeDevice` 现在指向 PC FastAPI（`http://127.0.0.1:8765`），不直接指向 Pi。PC FastAPI 新增了 autoprobe-device/1 的根路由 `/status`、`/jobs`、`/jobs/{id}`、`/jobs/{id}/cancel`、`/estop`、`/reset`，并转发到 Pi FastAPI 的同一组路由。Pi FastAPI 在同一个进程/端口 `8766` 上同时提供原来的 `/api/v1/...` bridge 和这些 device 路由；device 任务目前只记录目标坐标并返回 `done` + `simulated:true`，不控制运动机构。

关闭 `autoprobeAutoStart`、`auto_probe`/venv 不在默认位置或自动启动失败时，手动运行：

```powershell
cd D:\Doc\hackthon\auto_probe
.\.venv\Scripts\python.exe -m autoprobe --port 8775 --device http://127.0.0.1:8765
# 只做模拟时改用 --device mock
```

手动启动后终端会打印带 `?k=` 的启动链接；把它粘贴到 **DSH 右侧栏 → 树莓派 5 → 飞针调试 → 连接设置**，点「配对」。链接每次启动都会变，配对令牌只保存在 DSH 主机进程内。

自动启动相关配置：`autoprobeAutoStart`（默认 true）、`autoprobeBaseUrl`（默认 `http://127.0.0.1:8775`）、`autoprobeDevice`（默认 `http://127.0.0.1:<PC FastAPI 端口>`，当前 `8765`），可选 `autoprobeProject`、`autoprobeRoot`、`autoprobePython`、`autoprobeStartupTimeoutMs`。插件启动的 autoprobe 会在插件停用、DSH 退出或插件配置重载时结束；不要在测量任务执行中改地址、停用插件或重载 DSH。已经安装的 profile 如果仍是 `autoprobeDevice: mock`，要同步改成 `http://127.0.0.1:8765` 再重启，否则仍走模拟设备。

## 如何排查与测试

先查 PC `/health`，再查经 PC 代理的 `/api/v1/status`。`GET /api/v1/ping` 经 PC 访问 Pi，只在收到 Pi 的 `{"value":"PI_PONG"}` 后返回成功，不改变设备状态，也没有本机回退响应。`/health` 成功只说明本机进程正常，MCP 已连接也不代表 Pi 可达。设备路由 `424` 表示上游配置无效或缺失；`502` 表示 Pi 不可达或响应异常；`504` 表示等待 Pi 超时。遇到后两者，检查侧栏地址、Pi 启动日志、Wi-Fi 互通及 TCP `8766` 的访问规则。除非任务明确要求，不要用修改真实 LED 状态来验证。

```powershell
curl.exe --fail --show-error --max-time 5 http://127.0.0.1:8765/health
curl.exe --show-error --include --max-time 12 http://127.0.0.1:8765/api/v1/status
# autoprobe-device/1：PC FastAPI 代理到 Pi 的同一组根路由
curl.exe --fail --show-error --max-time 8 http://127.0.0.1:8765/status
# 飞针调试区域的上位机（执行前先按上一节启动 autoprobe）
curl.exe --fail --show-error --max-time 5 http://127.0.0.1:8775/api/project
curl.exe --fail --show-error --max-time 5 http://127.0.0.1:8775/api/device
.\.venv\Scripts\python.exe -m pip install -r bridge/requirements-test.txt
.\.venv\Scripts\python.exe -B -m pytest bridge/tests -q -p no:cacheprovider
node dsh-plugin/tests/autoprobe.test.mjs
node dsh-plugin/tests/autostart.test.mjs
node dsh-plugin/tests/pad-relay.test.mjs
node dsh-plugin/tests/client-render.test.mjs
```

飞针调试区域如果显示离线，先确认 `8775` 有进程监听、`/api/project` 能返回 JSON，再检查侧栏「连接设置」里的地址和配对链接。`/dsh-pi/autoprobe` 的代理只接受本机回环地址；不要把 autoprobe 地址改成局域网 IP。

PC/Pi 的 `/status` 是 autoprobe-device/1，和 bridge 的 `/api/v1/status` 不是同一接口。设备任务目前只保存 `channels` 里的目标坐标并返回 `done` + `simulated:true`，不做运动控制。`/jobs` 请求体里的 `job_id`、`channels[].x_mm/y_mm` 会被校验；错误以 autoprobe 的 `{"error":{"code","message","retryable"}}` 形状返回。PC device 代理对“连接被拒绝/连接超时”会短暂重试 3 次（约 1 秒），但读超时或已发出的请求不会盲目重试；侧栏在设备已知不可达时也会在计划阶段停止，不创建注定失败的任务。

测试覆盖 [HTTP 契约](<tests/test_api.py>)、[MCP 到 FastAPI 的转发](<tests/test_mcp_stdio.py>)、[Wi-Fi 绑定选择](<tests/test_pi_wifi.py>)、[焊盘坐标回执](<tests/test_pad_selection.py>)、[Pi/PC 设备协议](<tests/test_device_api.py>) 和 [侧栏焊盘坐标 relay](<../dsh-plugin/tests/pad-relay.test.mjs>)，不需要实体 Pi。若 Windows 沙箱阻止 stdio 子进程创建命名管道，区分环境限制和测试断言失败；不要把未运行的用例记为通过。

## 焊盘坐标回执

`POST /api/v1/pcb/pad-selection` 由 Pi 提供并接收 `{"pad_id","x_mm","y_mm"}`，Pi 只做无状态确认并回执 `{"received":true,"pad_id","x_mm","y_mm"}`，不保存、不执行任何命令。

现在侧栏会主动发送坐标，覆盖两条路径：

- **手动选中焊盘**：用户在飞针调试区域点焊盘或网络后，autoprobe 更新 `/api/selection`；Host 的 relay（约每秒一次）读取该 selection，通过 `/api/pin` 或 `/api/net` 解析出实际焊盘和坐标。
- **AI 需要探针到某个焊盘**：AI 调用 autoprobe 的 `/api/select`，或创建测量任务（autoprobe 会把首个通道设为当前 selection）；同一个 relay 也会读取并发送。只做 `dry_run` 规划、没有改变 selection 时不会发送，因为此时探针还不需要移动。

Host 把 `{pad_id,x_mm,y_mm}` POST 到本机 PC FastAPI 的 `/api/v1/pcb/pad-selection`，由 PC FastAPI 转发到 Pi，并校验 Pi 回执里的 pad_id、x_mm、y_mm 与发送值一致。Relay 按 `pad_id + x_mm + y_mm` 去重；发送失败会保留待发送状态并在下一次轮询重试。浏览器不直接调用 Pi，也没有重新增加 `/dsh-pi/pcb-pad` 路由；发送在 Host 进程内完成。

## 旧 PCB 解析器（未接线）

旧 PCB 组件在侧栏导入文件时只在本机解析，不经过 Pi。解析器（[`dsh-plugin/pcb.js`](<../dsh-plugin/pcb.js>)）曾自动识别立创 EDA **标准版**（`.json`，10 mil 单位）、**专业版** `.epcb`（JSON Lines，mil 单位）、专业版 **`.epro`** 工程 ZIP 归档，以及离线客户端 **`.eprj`/`.eprj2`** 本地工程（SQLite 数据库）。`.eprj` 的真实结构是：`documents` 表（`docType=3`）存 PCB 文档（V2 数组行：`DOCTYPE/CANVAS/LAYER/LINE/ARC/VIA/POLY/FILL/POUR/REGION/COMPONENT/ATTR`），`components` 表（`docType=4`）存封装定义（含 `PAD` 行），`coppers` 表存 `POURED` 覆铜多边形；解析器按 `COMPONENT` 实例的坐标与旋转把封装焊盘变换到板上，`ATTR` 中 key 为 `Footprint` 的值给出封装 UUID。输出为毫米坐标的焊盘（含 `shape`/`width_mm`/`height_mm`/`rotation`）、铜走线（含 `width_mm`）、过孔（`vias`）、钻孔（`holes`）、丝印线段（`silk`）、板框线段（`outline`）与覆铜多边形（`pours`），旧侧栏按层着色渲染。 [`dsh-plugin/zip.js`](<../dsh-plugin/zip.js>) 提供纯 Node 的 ZIP 读取（stored/deflate，带解压预算）；[`dsh-plugin/sqlite.js`](<../dsh-plugin/sqlite.js>) 提供纯 Node 的只读 SQLite 读取（表 B-tree、记录格式、溢出页、列名）。含圆弧（`ARC` 命令）的覆铜多边形暂不渲染。专业版坐标比例（mil）来自 KiCad 参考实现。这些文件当前不在插件打包清单中。

## 修改约定

- 新增设备接口时，先在 [models.py](<models.py>) 定义路径和请求／响应模型，再改 [Pi 路由](<pi_api.py>)、[Pi 客户端](<pi_client.py>)和 [PC 路由](<pc_api.py>)；按需再接入 [MCP](<mcp_server.py>) 或 [侧栏](<../dsh-plugin/client.js>)。为成功、错误和超时补测试。
- 飞针调试区域走 autoprobe 自己的接口，Host 代理固定在 `/dsh-pi/autoprobe`；不要把 autoprobe 接口混进 Pi bridge 的固定 `endpoints`，也不要在代理里增加任意 URL 或命令执行。
- 保持 MCP 工具只读；LED 写入默认禁用。测试写操作用 `BRIDGE_LED_MODE=mock` 和 `BRIDGE_LED_ALLOW_WRITE=true`，不要默认触碰物理指示灯。
- PC 服务只监听回环；Pi 服务只监听私有 Wi-Fi IPv4。HTTP 接口没有应用口令，在可信局域网使用，并用隔离网段或防火墙限制 Pi 的 TCP `8766` 仅供授权 PC 访问。不要增加任意 URL 转发、任意命令执行或设备文件路径输入。
- 完整部署、网络和接口说明见 [项目 README](<../README.md>)。
