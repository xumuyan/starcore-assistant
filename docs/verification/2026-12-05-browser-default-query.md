# SC-20261205-028 默认浏览器只读查询与无网址派发

北京时间：2026-12-05 07:25:33 +08:00。起点9d476cc8d24a9aeb47c9940a34d6a693747fec42，跟踪干净，仅原.local/未读未改。复核141相关96/完整1993/文档201、debug/mac/WebView/HUD原始exit0，不重复未变检查或推送。142首次实时远端128低速10秒超时，不能当作远端差异。

## 实现与范围

独立识别打开浏览器/请打开浏览器为url:null；进入/访问/打开动词缺网址仍拒绝。默认关闭与voice门禁、单飞、取消后等待真实settlement保持；有URL或显式指定浏览器不查询默认处理器。

新增随应用签名的MossBrowserResolver，只接受--resolve-default-browser；NSWorkspace.urlForApplication(toOpen:)分别查询http/https的固定.invalid URL，读取应用bundle ID，绝不调用open、修改注册、启动浏览器或发网络请求。仅两个处理器相同且属于Safari/Chrome/Firefox/Edge固定ID时返回固定短名；缺失/不一致/其他应用拒绝。Bundle ID不是签名身份验证，查询和启动间不是原子快照。

AssistantBridge始终以Bundle.main.url(forAuxiliaryExecutable:)覆盖继承的MOSS_BROWSER_RESOLVER路径；缺helper删掉继承值。构建先签helper再签应用，未安装。直接CLI宿主没有helper时明确失败。环境路径本身不是同用户篡改防护或发布信任。

Node启动查询子进程shell:false、固定参数、stderr忽略、stdout最多16字节。仅完整短名+换行、退出0且实际close可成功；error/流错误/超量/取消标记失败且至多一次SIGTERM，仍等待actual close。永久不close仍可能阻塞，没有新增强停政策。解析后再检查signal，取消期间不派发open；启动器继续只用/usr/bin/open -b固定ID，不猜网址、不回退、不重试、不修改默认浏览器。成功只说明交给系统、尚未确认窗口显示。默认请求失败提示明确指定浏览器。

## 验证与实际发现

初始红灯64项47通过/17失败、290.722ms/1；最终相关119/119、2504.748208ms/0。新增22项（含真实Node取消子进程、Swift纯策略fixture），沿用浏览器3000ms和真实子进程2000ms watchdog；Swift编译120000ms/fixture20000ms。覆盖默认与具名分流、非法/不完整输出、非零/signal/error、取消后真实close、无回退、未保存指令、Swift四ID及不一致/缺失拒绝、原生打包接线路径。

最初JXA只读探测返回null，不作为系统无默认浏览器证据；随后Swift旧CoreServices查询证明存在一致处理器，出现弃用警告，正式实现使用NSWorkspace API。首次实际helper→合成open检查因当前默认处理器不在白名单而退出1，记录native.log/.exit。只读定位确认HTTP/HTTPS一致但属于其他应用；不记录真实应用路径/配置，不扩大白名单或改变默认。随后按实际边界验证原生查询拒绝且零启动，BROWSER_NATIVE_UNSUPPORTED_REFUSAL_PASS/0。这不是成功启动验收；本机仅说打开浏览器仍不可用，需要显式指定受支持浏览器。

mac构建0、APP_BUILT/RUST_HOST_READY，helper及应用ad-hoc签名验证通过，未安装。受影响嵌入服务debug构建及两轮实际合成WebView通过，T1_RECOVERY_SOURCE_UNCHANGED；后续修改默认失败提示，重新构建和WebView，未重复不受影响mac/HUD。旧HUD实际离线WKWebView PASS/0，消息仍止于fixture。原始/private/tmp/moss-r142-{red,related,related-final,related-complete,mac,build,build-final,webview,webview-final,hud,native,native-refusal}保留，完整回归待实际结果。

## 未验收

不能视为B7完成。仅支持四浏览器的默认无网址查询路径，其他系统默认浏览器、新壳设置/收音/执行器、真实人声和实际窗口/页面未验收；未启动真实浏览器。新Tauri无浏览器执行器，audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在。

完整T0–T4/B1–B8不缩减：视觉焦点穿透、多屏/DPI、Spaces睡眠性能可访问性；生产单消费者与原配置加密历史迁移备份回滚；唤醒连续对话声音字幕右Ctrl跨应用听写；完整历史设置/Codex原聊天/默认Beam/微信付款手机实收；永久阻塞、总资源释放、长稳与断电恢复；许可持久源码分发、签名公证更新信任、macOS安装回滚与Windows独立构建真机均未完成。T1未整体验收，完整新版未交付/未安装。真实配置与.local/未读未改，微信停用保留，未调用付费供应商。无可用goal_verdict，不声称正式登记。

最终完整回归：npm test一次/default并发/原截止，2016/2016、192605.278334ms/0，零失败/取消/跳过/todo；原始/private/tmp/moss-r142-full.log/.exit。最终debug4.82s/0、两轮WebView PASS/0；未再运行不受影响的mac/HUD。新增实现测试22项，另新增1项文档检查。

文档202/202、682.010833ms/0；七个JS语法与git diff --check通过。本条所在提交 feat: [SC-20261205-028] resolve allowlisted default browser for voice；普通push和独立remote按实际结果核对，不预填成功。
