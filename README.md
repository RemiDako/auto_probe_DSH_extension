# DSH × 树莓派 5

在 DSH 原生右侧栏查看树莓派的主机名、型号、运行时长和 LED 状态；在 Pi 端明确允许写入后，可在侧栏开关 LED。Agent 通过官方 Python MCP SDK 提供的两个**只读**工具查询同一台树莓派。现有左侧会话栏不受影响。

```text
DSH 右侧栏 → DSH Host 同源代理 ────┐
                                    ├→ PC FastAPI (127.0.0.1:8765) → HTTP / Wi-Fi 局域网 → Pi HTTP API (WLAN IPv4:8766)
DSH Agent → Python MCP (stdio) ──────┘
```

启用插件时，DSH 自动启动本机 PC FastAPI，并注册 Python MCP；停用插件时一并卸载。两个 PC 进程默认使用项目根目录的 Python 虚拟环境。**只有 PC FastAPI 直连 Pi**；MCP 仍通过 `stdio` 与 DSH 通信，并通过本机 FastAPI 调用固定的只读接口。Pi 端不安装 MCP SDK。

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

1. 打开一个 DSH 会话 → 从会话右上角打开右侧栏 → 在 **开始** 页选择 **树莓派 5**。如果当前没有打开 **开始**，使用 **+（新标签页）**。面板会自动读取一次，之后可按 **刷新**。
2. **PC 连接桥**只表示本机 FastAPI 可以响应。Pi 离线或上游未配置时，设备卡会另外报错。
3. 在新会话中说：“请用 `mcp__pi5__get_status` 读取树莓派的型号和运行时长，再用 `mcp__pi5__get_led` 查询 LED 状态。” Agent 不具备本插件的写工具。在 DSH 的 MCP 设置中可查看 `pi5` 的连接状态。DSH 与本机 MCP 的连接不代表实体 Pi 已经在线。
4. LED 无法点击时检查模式和权限。切换后仅在收到设备确认时更新状态；如果请求失败，先刷新确认实际状态，不要假设未执行。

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
```

本机测试使用模拟 Pi。真实 WLAN 连通性需使用本节之前的 PC 与 Pi 检查步骤单独验证。
