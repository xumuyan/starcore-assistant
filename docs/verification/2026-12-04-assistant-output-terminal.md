# SC-20261204-068 输出无error终止的drain

北京时间2026-12-04 20:55:48 +08:00读取相关结果。起点8f9b31ce262f356d6d7e3c2030a4010842dbde18/跟踪干净/原.local/。读取根规则PLAN/log并查src/test/test-helpers/docs嵌套规则。102轮25/1534/164原始exit0复用，最终文档431.302416ms区别702.136834ms，旧push128低速超时保留。首次本轮实时远端明确df3d9b657dc8d1e1e816abd52e575139611b3e4d，选定cargo/rustc/moss-host/git-remote无匹配，不泛化为全进程清理；因此只补做未成功push。r103-push-existing.log/.exit实际df3d9b6..8f9b31c/exit0。后续独立远端查询第一次外层20s命令超时且文件为空，无可引用query exit；第二次r103-remote-recovered.err低速10s/128，不能说独立远端确认完成。不重跑102成功测试，不读.local/。

## 输出终止

旧host仅监听error/预算失败；没有error的stdout finish或close不能触发停止准入，输入仍打开且工作在途时不会退出。新增两个实际事件观察，先置outputTerminated，再在非finishingOutput时置outputFailed/shutdown。finishingOutput仅在pending/dictation/ASR/memory结束后、host最后finish stdout前设置；已进入shutdown但仍有在途工作时发生terminal仍算输出失败，不因closing而误判为正常。事件触发不等于所有业务settle，仍走原drain，正常EOF success exit0行为保留。

已观察terminal的stdout不再次调用finishAssistantOutput，避免特殊process.stdout在先end/destroy后重复finished/end无法完成等待。不是因为cancel或destroy调用返回而跳过：只有实际finish/close事件才记录。正常host主动end过程中出现close/finish由原finish helper负责等待与错误判定；纯close意外和提前finish均最终code1。error handler继续有效，重复shutdown幂等。不改原生源/sidecar嵌入依赖，复用既有89轮debug/WebView与native构建证据，不重复应用构建安装。

## 受控真实host检查与失败保留

新增hook复用真实LocalASR exclusive队列/SQLite+合成ASR gate/IPC，通过fixtureCloseOutput标记在setImmediate对实际process.stdout.destroy()或end()，不是自然parent关闭管道。监听实际terminal后setImmediate往stderr写观察标记；测试要求之前无fixture-output-error，因此不是EPIPE路径代验。两种terminal×ASR成功/失败共4场景：必须cancel+1、stdin仍开、无提前dispose/memory/exit，之后configure被忽略，release后settled→ASRdisposed→memoryclosed并child1/signalnull。保留4s watchdog/test5s/3s polling/65536byte总输出预算。

原实现4/4失败586.273042ms/exit1，cancel数量不足，r103-repro.log/.exit。初版仅事件监听后相关命令15s被工具截断，r103-related.log有3项约4s失败而没有完整结果或.exit，不写通过。随后检查进程与日志，不杀不明归属的其他Node/浏览器进程；独立四场景诊断r103-terminal.log/.exit为4/4失败16118.635333ms/1，实际child为SIGKILL而非1/null（看门狗）。此诊断不是重复成功测试。增加actual terminal记忆、不重复结束后，r103-related-final.log/.exit相关23/23、975.921959ms/0：closed4+budget-host2+finish4+broken2+input4+host-input1+drain3+cancel3。

完整回归/文档后记。测试IPC可保活、ASR合成、stdout结束人为触发，不证明有效模型推理、自然关闭/背压或整壳退出。已观察stdout终止不是父ACK/paint/读取；终止事件之前已有写缓冲如何被平台discard不被包装成送达。永久未settle/未发事件、stderr、构造期异常、外部父强杀、总资源与历史97/74/76仍未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第103轮最终实际结果

北京时间2026-12-04 20:59:05 +08:00读取完整回归结果。相关23/23（975.921959ms/0），文档165/165（516.794625ms/0）。完整默认并发npm test 1539/1539、88630.679625ms/exit0，无失败取消跳过；/private/tmp/moss-r103-full.log/.exit保留。原实现4/4失败、初版不完整相关日志和4/4看门狗诊断失败保留；未延长预算或降并发，修正后仅一次完整回归。完整npm含Rust构建，不重复应用构建/安装。

仅actual stdout终止时drain，不是有效ASR/自然管道故障/整壳业务验收，全目标与历史97/74/76缺口保留。diff check通过；旧批补推0，但截至上述时间独立远端未确认；本批普通push/最终文档和独立远端另报。无新goal_verdict工具调用或登记。
