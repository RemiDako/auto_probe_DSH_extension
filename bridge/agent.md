# Agent 指南：bridge

## 这个目录是什么

`bridge/` 是 DSH 树莓派 5 插件的 Python 后端。它负责把侧栏和 Agent 的请求送到 Pi，不包含界面代码。

```text
DSH 侧栏 → DSH Host 同源代理 ─────┐
                                  ├→ PC FastAPI（127.0.0.1:8765）→ Wi-Fi 局域网 → Pi HTTP API（WLAN IPv4:8766）
DSH Agent → stdio → Python MCP ───┘
```

只有 PC FastAPI 直接访问 Pi；不要让 MCP 绕过它，也不要让浏览器直连 Pi。Pi 不运行 MCP，只运行 HTTP 服务。当前方案使用 Wi-Fi，不需要 USB/RNDIS。

## 从哪里入手

| 文件 | 职责 |
| --- | --- |
| [pi_wifi.py](<pi_wifi.py>) | Pi 启动入口。自动发现已启用的 Wi-Fi 接口及其私有 IPv4，只绑定所选地址的 TCP `8766`，不会回退到有线网卡或 `0.0.0.0`。 |
| [pi_api.py](<pi_api.py>) | Pi 端 HTTP 路由，读取设备状态并按配置控制 LED。 |
| [pc_api.py](<pc_api.py>) | PC 回环 HTTP 服务；统一向 Pi 转发固定路由。 |
| [pi_client.py](<pi_client.py>) | PC 到 Pi 的 HTTP 客户端：固定路径、请求超时、响应大小与模型校验。 |
| [mcp_server.py](<mcp_server.py>) | 官方 Python MCP SDK 的 stdio 服务；只调用 PC FastAPI 的读取接口。DSH 只读工具为 `mcp__pi5__get_status`、`mcp__pi5__get_led` 和 `mcp__pi5__ping`。 |
| [settings.py](<settings.py>)、[models.py](<models.py>)、[http_api.py](<http_api.py>) | 运行配置、共享 HTTP 路径和数据契约、公共 FastAPI 初始化。 |
| [DSH Host](<../dsh-plugin/index.js>)、[侧栏](<../dsh-plugin/client.js>) | 位于本目录外，负责子进程生命周期、同源代理与编辑设备地址。 |

## 如何运行

命令均从**包含 `bridge/` 的项目根目录**执行。PC 与 Pi 各自创建虚拟环境，不要跨机器复制 `.venv`。

**Pi（Raspberry Pi OS）：**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r bridge/requirements-pi.txt
.venv/bin/python -m bridge.pi_wifi
```

启动时无需输入 IP。若多个 Wi-Fi 接口满足条件，可追加 `--interface wlan0`（以实际接口名为准）；同一接口有多个符合条件的 IPv4 时仍会报错，不替操作者猜选。若 DHCP 更换了地址，重启 Pi 服务，然后将它打印的新地址保存到 DSH 侧栏。

**PC（Windows）：**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r bridge/requirements-pc.txt
```

安装并启用 DSH 插件后，插件自动启动本机 FastAPI 和 MCP；停用时一并卸载。正常使用不要手动起第二套进程。Pi 地址在 **DSH 右侧栏 → 树莓派 5 → Wi-Fi 地址** 查看和保存，默认 `http://10.10.103.50:8766`，URL 不含 `/22`。插件将保存值作为 `BRIDGE_PI_BASE_URL` 传给 PC FastAPI；用户不用手动设置变量。只有脱离插件调试 PC FastAPI 时，才需要自行向进程提供上游地址；那时入口是 `python -m bridge.pc_api`。

## 如何排查与测试

先查 PC `/health`，再查经 PC 代理的 `/api/v1/status`。`GET /api/v1/ping` 经 PC 访问 Pi，只在收到 Pi 的 `{"value":"PI_PONG"}` 后返回成功，不改变设备状态，也没有本机回退响应。`/health` 成功只说明本机进程正常，MCP 已连接也不代表 Pi 可达。设备路由 `424` 表示上游配置无效或缺失；`502` 表示 Pi 不可达或响应异常；`504` 表示等待 Pi 超时。遇到后两者，检查侧栏地址、Pi 启动日志、Wi-Fi 互通及 TCP `8766` 的访问规则。除非任务明确要求，不要用修改真实 LED 状态来验证。

```powershell
curl.exe --fail --show-error --max-time 5 http://127.0.0.1:8765/health
curl.exe --show-error --include --max-time 12 http://127.0.0.1:8765/api/v1/status
.\.venv\Scripts\python.exe -m pip install -r bridge/requirements-test.txt
.\.venv\Scripts\python.exe -B -m pytest bridge/tests -q -p no:cacheprovider
```

测试覆盖 [HTTP 契约](<tests/test_api.py>)、[MCP 到 FastAPI 的转发](<tests/test_mcp_stdio.py>)和 [Wi-Fi 绑定选择](<tests/test_pi_wifi.py>)，不需要实体 Pi。若 Windows 沙箱阻止 stdio 子进程创建命名管道，区分环境限制和测试断言失败；不要把未运行的用例记为通过。

## 修改约定

- 新增设备接口时，先在 [models.py](<models.py>) 定义路径和请求／响应模型，再改 [Pi 路由](<pi_api.py>)、[Pi 客户端](<pi_client.py>)和 [PC 路由](<pc_api.py>)；按需再接入 [MCP](<mcp_server.py>) 或 [侧栏](<../dsh-plugin/client.js>)。为成功、错误和超时补测试。
- 保持 MCP 工具只读；LED 写入默认禁用。测试写操作用 `BRIDGE_LED_MODE=mock` 和 `BRIDGE_LED_ALLOW_WRITE=true`，不要默认触碰物理指示灯。
- PC 服务只监听回环；Pi 服务只监听私有 Wi-Fi IPv4。HTTP 接口没有应用口令，在可信局域网使用，并用隔离网段或防火墙限制 Pi 的 TCP `8766` 仅供授权 PC 访问。不要增加任意 URL 转发、任意命令执行或设备文件路径输入。
- 完整部署、网络和接口说明见 [项目 README](<../README.md>)。
