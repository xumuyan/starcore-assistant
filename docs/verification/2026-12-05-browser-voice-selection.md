# SC-20261205-027 指定浏览器语音操作

北京时间：2026-12-05 07:05:38 +08:00。起点8d54cd8fa5efced8afe8ae0e5632259cd774b03b；跟踪干净，原.local/未读未改。实时remote-before status0精确同HEAD，上轮81/1977/200、mac与离线WKWebView原始exit0复用，无补推。

## 实现

扩展固定字面指令：打开Safari/Chrome/Firefox/Edge浏览器，可选进入/访问/打开加明确HTTP/HTTPS网址。英文名大小写不敏感，精确匹配；不接受任意应用名/路径/bundle ID、模型输出或推测网址。未指定浏览器的网址路径保持系统默认处理器；仅说打开浏览器仍须补网址，未修改默认浏览器设置。开关默认关闭，仍只接受source.voice===true；Codex显式意图优先。

原生启动边界仅macOS /usr/bin/open、shell:false、stdio:ignore。指定浏览器以固定-b bundle ID列表（com.apple.Safari/com.google.Chrome/org.mozilla.firefox/com.microsoft.edgemac）和至多一个已验证URL传入；无网址只传固定浏览器ID。Object.hasOwn拒绝原型链名称，不接收路径/参数，不安装、不使用-a或Shell，不自动回退或重试。无网址成功文案仅说请求交给系统、尚未确认窗口显示；有网址尚未确认页面加载。browserPending保持至实际close，取消不撤销已派发副作用；永久不close仍等待。

旧HUD帮助同步说明可用指令和限制，无新增导航或配置字段。隔离Tauri sidecar未注入启动器，仍不能启动浏览器。固定bundle ID不是应用签名/身份验证；LaunchServices注册冲突、未安装、已有窗口/恢复会话行为均未实测。

## 验证

新增15项测试。红灯40项：30通过/10失败、313.765708ms/1；首相关91/91、733.706667ms/0，扩展故障与合成唤醒后最终相关96/96、974.12225ms/0。覆盖四浏览器精确意图与固定argv、URL/无URL、拒绝路径/伪造ID/原型字段/危险协议、URL动词缺内容、语音和开关门禁、在途取消不可重复派发、不保存原指令、失败无回退、error不等于close、signal/非零退出、平台与预取消、合成ASR无供应商调用。沿用3000ms截止，无真实浏览器/付费请求。

受影响嵌入服务debug构建7.34s/0；两轮实际WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0。旧HUD复用140已编译且未改fixture，加载本批HTML，BROWSER_SETTINGS_WEBVIEW PASS/0；不是物理点击或视觉验收。npm run build:mac:check退出0，APP_BUILT/RUST_HOST_READY，仅dist本地构建，未安装。查询mac.exit时构建尚未结束，组合命令曾返回1；随后实际mac.exit0核实，不当作构建失败或提前成功。

原始/private/tmp/moss-r141-{remote-before,red,related,related-final,build,webview,hud,mac}；日志/exit分别保留。完整回归待实际结果。

## 未验收

不能视为B7完成：仅说打开浏览器、新壳设置收音、真实浏览器选择/启动/页面/权限/物理语音仍未验收；本批仅固定白名单解析与派发，未验证LaunchServices实际身份或运行结果。

完整T0–T4/B1–B8不缩减：参考视觉焦点穿透、多屏/DPI、Spaces睡眠性能键盘VoiceOver；生产单消费者、唤醒连续对话声音字幕右Ctrl跨应用听写；完整历史设置生产配置加密历史迁移备份回滚；供应商/Codex原聊天交接/默认Beam/完整浏览器/微信付款手机实收；永久阻塞完整资源释放长稳断电恢复；许可持久源码分发来源签名公证更新信任；macOS安装回滚和Windows独立构建真机仍未完成。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。无可用goal_verdict工具，不宣称正式登记。未读真实配置或.local/、未修改生产应用、未启用提醒。

最终完整回归：npm test一次/default并发/原截止，1993/1993、193282.01ms/0，零失败/取消/跳过/todo。原始/private/tmp/moss-r141-full.log/.exit。四个改动JS语法与git diff --check通过。完整回归后仅回填结果，不重复未变实现测试。

文档201/201、612.901666ms/0；本条所在提交 feat: [SC-20261205-027] add allowlisted browser voice selection。最终文档、普通push及独立远端按实际结果核对，不预填线上成功。
