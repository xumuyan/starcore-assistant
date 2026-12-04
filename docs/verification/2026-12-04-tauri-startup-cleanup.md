# 启动失败后的单次服务清理（SC-20261204-076）

北京时间：2026-12-04 23:40:08 +08:00读取结果。

## 起点和发布恢复

第111轮起点ff697d7fcd0fd9d0c0de0dc8529f4cc3121cbf97，跟踪干净，原.local/未读。直接读取r110相关46/46、477.806667ms/0；完整1574/1574、180380.491709ms/0；最终文档172/172、718.924958ms/0；debug5.62s/0和两轮WebView PASS/源未变，未重复未变成功检查。初始live远端02efb6d/0，普通补推02efb6d..ff697d7/0及独立远端完整ff697d7/0成功（r111-push-existing、remote-existing）。SC075现在已发布，不把上轮失败说成成功，历史网络失败保留。

## 实现与失败复现

旧start catch直接memory.close，抛错则跳过service引用清理和统一启动错误；后续close再次尝试不确定的数据库清理。新增四个真实临时加密SQLite测试，配置失败、DB实际close后抛undefined/Error，分别close与启动重叠/不重叠；旧实现4失败/0通过、168.432209ms/exit1（r111-red），可见2 !== 1。模拟抛错不是原生SQLite真实故障或物理资源泄漏证明。

releaseService先取归属并清service引用，再独立尝试keys={}与memory.close；保留第一个cleanup失败（包括undefined）。启动失败仍只返回isolated service start failed，后续稳定close Promise读取保留的cleanup失败并拒绝，不能因service引用已清就误报释放成功；并发close等待starting/pending后同样报告。关闭中的cancel失败维持已有优先级；不重试不确定的cleanup。phase closed只是退休，不表示释放成功。

没有修改AssistantService、生产Swift、Rust协议、音频/Codex入口或真实配置；共享服务对象仍只限隔离会话。

## 验证

- 初始修改相关44/44、515.624167ms/0。补充清理回调重入close、启动失败但成功释放、keys setter失败仍尝试DB后，最终相关46/46、710.306125ms/0（r111-related-final）。包含原取消throw undefined/Error、pending成功/失败、DB异常、配置与聊天drain、request-session回归。
- 实际debug重建5.33s/exit0；两轮实际WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r111-build/webview）。这是合成服务流程，不是设备真实业务验收。无Swift/Rust源改动，不重跑未变mac构建。
- 完整默认并发npm test及最终文档结果后补；git diff --check提交前检查。

## 遗留

原生SQLite异常未模拟到真实未释放句柄；测试故意先实际关闭再抛错。keys setter为合成注入，不是当前生产对象描述符。真实内存/字符串物理清零、异步cancel、永久阻塞、startupAbort.abort早于close预约等边界未由本批解决。关闭失败后的实际资源释放不确定，不自动重试或安装。构造函数若在赋值前失败的资源归属仍待单独评估。

完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者与真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、总资源永久阻塞断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。

证据/private/tmp/moss-r111-*.log/.exit；不提交私人载荷、不读.local/、不安装替换现用沐言。无goal_verdict调用或成功登记，不编造调用ID。


### SC076 完整结果

北京时间：2026-12-04 23:44:10 +08:00读取默认并发npm test结果：1581/1581、192228.766ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r111-full.log/.exit）。初始文档173/173、633.406125ms/0；最终更新后执行文档测试，git diff --check提交前检查。保留旧实现4失败和历史失败，不以通过证明原生SQLite异常/永久阻塞/真实设备验收。当前相关46/46、debug5.33s与两轮WebView成功；完整新版未交付、未安装，范围和未验收项不变。对应本条所在提交，主题fix: [SC-20261204-076] retain startup cleanup failure without retry；本批发布在提交后执行并独立查询，不预先记成功。
