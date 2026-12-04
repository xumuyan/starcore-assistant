# SC-20261205-026 浏览器语音开关与旧宿主兼容

北京时间：2026-12-05 06:48:37 +08:00。起点66d9c310ee27bdb39349ee7b57993faf8eb3bf9c，跟踪干净、原.local/未读未改。实时remote-before status0精确同HEAD，确认上轮补推已生效，不重复推送。139相关90/完整1972/文档199、debug5.85s及两轮WebView原始exit0复用。

## 实现及边界

旧HUD设置页新增原生checkbox和说明，默认关闭，须保存后生效。仅收到host合法布尔browserVoiceEnabled才允许编辑；缺失或非布尔时复位关闭并禁用，不将UI存在等同执行能力。保留原设置提交/配置回执流程、无新导航。说明明确仅唤醒语音、明确HTTP/HTTPS、系统默认处理器、不支持其他应用或仅说打开浏览器、取消不能撤销已派发操作、回执不等于页面加载。

纠正139的疑虑：AssistantBridge.save原样发送settings，configured接收完整字典后persistConfiguration，LocalAssistantVault以JSON加密保存，不存在已观察到的Swift字段白名单丢弃。此处是源码核对，不代表真实Swift加密保存本字段的端到端验收。旧Rust宿主不返回该字段时UI保持禁用。新壳设置/收音仍未接通。

## 验证

新增4项测试，旧实现7项中3通过/4失败、222.664084ms/1。修改后相关81/81、522.16525ms/0：真实页面脚本的默认/启用/关闭/回执/缺失与非布尔旧配置、其余字段保持；临时加密SQLite中的实际AssistantService.configure→语音指令→合成启动器路径，开关关闭后不再启动。没有真实语音/网页/凭据。

新增test/fixtures/browser-settings-webview.swift：非持久WKWebView加载本地HUD，无窗口、不激活应用，不创建AssistantBridge/host/vault，消息全部终止于测试接收器；保存两次与旧配置复位、实际DOM自检。30秒watchdog不放宽。首次FAIL因接收器未列入页面原有tasks只读消息，diagnostic明确UNEXPECTED_ACTION tasks；补齐固定允许名单后BROWSER_SETTINGS_WEBVIEW PASS/0。这不是产品失败，也不是物理点击、视觉或VoiceOver验收。

npm run build:mac:check退出0，APP_BUILT与RUST_HOST_READY；仅dist本地构建与ad-hoc签名校验，未安装。fixture swiftc编译0。client/hud/app.js与新增测试语法、git diff --check通过。嵌入sidecar/React/Rust未变，复用139新壳debug及WebView，不重复。完整回归待实际结果。

原始/private/tmp/moss-r140-{red,related,mac,webview,webview-diagnostic,webview-final}.log及对应exit；webview-diagnostic仅日志。可复现：swiftc -parse-as-library -framework AppKit -framework WebKit test/fixtures/browser-settings-webview.swift -o <临时目录>/check，然后 <临时目录>/check "$PWD/client/hud"。不启动生产应用。

## 未验收

不能视为B7完成：新壳UI与收音、仅打开默认浏览器、指定浏览器及真实LaunchServices操作未接通/验收；不验证默认处理器身份、页面重定向，永久不close仍会等待。真实配置/加密数据未读取或修改，生产应用未安装或替换。

完整T0–T4/B1–B8范围不变：视觉焦点多屏/DPI/Spaces睡眠键盘VoiceOver、真实唤醒连续对话声音字幕右Ctrl安全插入、完整历史设置生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/完整浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装回滚及Windows独立构建真机仍未完成。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。无可用goal_verdict工具，不声称登记。

最终完整回归：npm test一次/default并发/原截止，1977/1977、211167.092167ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r140-full.log/.exit。全量后仅回填结果，未重复未变实现测试。

文档200/200、689.897875ms/0；本条所在提交 feat: [SC-20261205-026] expose opt-in browser voice settings。最终文档检查、普通push及独立remote按实际输出报告，不预填线上成功。
