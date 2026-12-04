# SC-20261205-029 系统默认浏览器原生派发

北京时间：2026-12-05 07:37:43 +08:00。起点442aad560aa39eb9c15e62facac5557b1e791f4a；跟踪干净，仅原.local/未读未改；实时remote status0精确匹配，无重复push。复用142相关119/完整2016/最终文档202/mac/debug/WebView/HUD成功exit；本批受影响mac/HUD重新检查。

## 实现

默认关闭、voice门禁、单飞、取消归属和显式Safari/Chrome/Firefox/Edge白名单保持。无网址的系统默认浏览器不再限于四品牌：NSWorkspace只读查询HTTP/HTTPS，规范化路径后必须为同一file .app，CFBundlePackageType=APPL、有非空bundle ID、CFBundleURLTypes声明http和https。已知品牌返回旧短名，其他浏览器返回固定system，不跨进程传真实路径或bundle ID。元数据只是能力筛选，不是签名身份认证或证明应用诚实；查询和启动不是原子操作。

新增固定--open-default-browser操作，不接受额外URL、路径、ID或参数；原生进程重新查询并校验当前默认应用后NSWorkspace.openApplication，不猜网址、不改默认、不回退重试。configuration激活应用且不加recent items；只有系统completion收到application且无error才输出opened换行。不是窗口显示或页面加载确认；应用已有会话可能恢复。

Node协议仍stdout最多16字节、shell:false、实际close后结算。查询取消/error至多一次SIGTERM；启动前取消拒绝，启动后取消/error/溢出不kill或重试，仍保留所有权直到close，避免假装撤销已派发操作。永久不close仍可能等待，没有强停策略。旧host接线，新Tauri执行器仍未接通。

## 验证

红灯77项/67通过/10失败、2088.776667ms/1。相关最终130/130、4671.868791ms/0，新增11项JS测试并扩充Swift策略fixture：其他浏览器、HTTP/HTTPS不一致/缺失、非app/网络路径、缺元数据/协议、固定参数拒绝、错误输出/溢出/非零/signal、取消后不kill且等待close、真实Node子进程自然关闭。保持原3000ms测试/2000ms watchdog、Swift编译120000ms和运行20000ms。不是实际浏览器启动测试。

mac build:mac:check exit0，APP_BUILT/RUST_HOST_READY，未安装；codesign --verify --strict对helper与应用分别退出0。旧HUD实际离线WKWebView BROWSER_SETTINGS_WEBVIEW PASS/0。嵌入服务及新壳未变，复用142最终debug4.82s和两轮WebView PASS/source unchanged；没有重跑未变检查。

只读本机探测确认同一应用/APPL/声明两种协议。首次原生查询检查在mac.exit尚不存在时运行旧产物，native.log退出1/default browser unavailable；不将其当成新产物失败或成功。构建exit0后重新以新打包助手查询，返回system，合成open回调恰好一次，BROWSER_SYSTEM_NATIVE_QUERY_SYNTHETIC_OPEN_PASS/0。没有启动真实浏览器，不能声称窗口已显示；142的“不支持其他品牌”已由本批实现解除，历史失败证据保留。

原始/private/tmp/moss-r143-{red,related,related-final,mac,hud,native,native-final}日志与exit。完整回归待实际结果。

## 未验收

不能视为B7完成。新壳设置/收音/执行器、真实人声/实际窗口/页面仍未验收；应用身份验证、注册冲突、启动期间默认变化、永久不close尚无完整保障。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在。

完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠性能可访问性；生产单消费者、原配置加密历史迁移备份回滚；唤醒连续对话声音字幕右Ctrl跨应用听写；完整历史设置、Codex原聊天、默认Beam、微信付款手机实收；总资源释放长稳断电恢复；许可持久源码分发、签名公证更新信任、macOS安装回滚与Windows独立构建真机未完成。T1未整体验收，完整新版未交付/未安装；真实配置/.local/未动，微信停用保留，未调用付费供应商。无可用goal_verdict，不声称正式登记。

对应 Git 提交：本条所在提交，feat: [SC-20261205-029] dispatch system default browser through native helper。

最终完整回归：npm test一次/default并发/原截止，2028/2028、191262.55825ms/0，零失败/取消/跳过/todo，原始/private/tmp/moss-r143-full.log/.exit。六个改动JS语法及git diff --check通过。文档初检203/203、839.717333ms/0。完整回归后仅回填文档结果，不重复未变产品检查。普通push及独立remote按实际结果核对，不预填线上成功。
