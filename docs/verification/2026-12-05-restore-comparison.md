# SC-20261205-036 未改代码复核与普通/诊断worker对照

北京时间：2026-12-05 10:55:28 +08:00（记录时间）。本批仅记录调查证据和更新文档检查；没有性能修复、未改产品/测试helper/原生/前端，不新增模型/采集，不代表功能完成。完整T0–T4/B1–B8范围不变。

## 默认完整回归（035原代码不变）

`npm test`，默认并发、原截止和断言。2079项/2077pass/1fail/1cancel、364265.151417ms/exit1，未通过。

1. `test/desktop-restore-worker.test.mjs:63`：50000行认证/50001与损坏超量拒绝/字节保持/父响应性仍整体15000ms截止；15011.032834ms超时取消。populate140ms、authenticate5380ms、over-limit14879ms，超量检查未全部完成。
   - 父填充区间5256ms、thread CPU580+43ms；worker在线211ms、8s采样thread CPU668+42ms。
   - 正常结束汇总终于取得：wall8911ms、thread CPU731+43ms、ELU8909+0ms；最终sqlite50012次/982ms、crypto250000次/1927ms、yield910次/4190ms。
   - receipt9286ms/实际exit9329ms，原actual exit/drain保持。beforeExit到父receipt/exit时窗不同，不直接相减当作消息处理CPU时间。
2. `test/dictation-native.test.mjs:21`：原生纯音频/热键fixture总65464.45625ms；编译后执行阶段`spawnSync fixture ETIMEDOUT`，原30000ms执行截止触发，signal SIGTERM、stdout/stderr为空。不是编译失败；不推断设备/热键/权限缺陷。未放宽原120000ms编译/30000ms执行，不增加全局串行。

日志`/private/tmp/moss-r151-baseline-full.log`及退出文件只作本机证据，不提交原始输出或private内容。测试只有合成临时数据。多处墙钟远大于线程CPU，与大量等待相容，但不足以确定调度/阻塞I/O/外部负载因果，更不能归罪于特定进程或终止未核实进程。

## 同一数据库worker对照（非完整回归）

完整回归结束后，临时独立脚本创建私有临时目录/真实adapter加密空库，使用LocalVault逐行seal同样50000行合成内容、原格式/AAD/ID与单次SQLite事务；准备888ms、thread CPU534347+53120微秒。

同一数据库按固定顺序运行`superviseRestore`，每次原10000ms监督、实际worker退出后校验原文件逐字节一致，未并行、未重试，资源限制与launchRestoreWorker/launchPhaseWorker原样：

|顺序|入口|含退出与文件比较的墙钟ms|正常结束汇总|
|---|---|---:|---|
|1|普通产品worker|1330|无诊断|
|2|测试诊断worker|1323|wall1242、CPU586+32、ELU1241+0ms|
|3|测试诊断worker|1354|wall1259、CPU584+34、ELU1259+0ms|
|4|普通产品worker|1317|无诊断|

两次诊断都sqlite50012次、crypto250000次；yield783与784次，保留64行/8ms时间片策略。每次成功通过完整认证，最后正常移除本轮临时目录。脚本与输出在`/private/tmp/moss-r151-compare.mjs`/`.log`，exit0；没有生产/.local/真实密钥/模型/音频访问。该对照仅在全回归结束后进行，不制造并发负载、不作为完整并发通过证据。

这4次没有观察到明显诊断额外耗时，但样本少、时序与负载不同，不证明零开销、全并发无影响或长期性能。不能因一次对照把034/035失败归为环境，也不移除有用诊断或降低断言掩盖失败。

## 定向验证

随后原3文件（dictation-native、desktop-restore-worker、restore-phase-metrics）默认并发、原截止19/19、12373.475584ms/exit0，0fail/cancel/skip。两项此前失败均未复现，仍不是因果闭环。只更新文档与文档测试，不重复完整回归冒充修复；本次明确保留完整失败结论。文档检查210/210、834.1385ms/0；git diff --check通过。

## 发布与下一步

035已普通push成功并独立核实远端4965ea0afb98aaf88e877238b62be450e169c096，包含034619187fc8b3d42b8a25c2d08fbb1c386a931a388，历史网络阻碍解除；035最终文档209/209、1750.44125ms/0。本批提交/普通push/独立remote按实际核实，不强推。

下一步：停止无修改重复完整回归；做可验证的准备/认证热点剖析或可重复负载归因，必须保持密钥/格式/AAD/每行独立认证和全量检查，不用超时放宽/行数降低/默认并发降低替代修复。原生fixture运行超时也需继续定位；不自动安装生产、不申请权限、不读真实数据、不变微信停用状态。

T1未整体验收，完整新版未交付/未安装。音频配置UI非捕获入口，受信ASR工厂/模型包/真实唤醒回答播放字幕未接通；audio: false、codex: false、bundled runtime not available、非macOS隔离拒绝仍保留。视觉焦点/多屏Spaces睡眠/可访问性、配置加密历史迁移备份回滚/生产单消费者、右Ctrl听写/Codex原聊天/默认Beam/受限浏览器/微信付款手机、永久阻塞/总资源/断电、许可分发/签名公证/安装回滚/Windows与145历史失败均有未验收项。

对应Git提交：本条所在提交，docs: [SC-20261205-036] record restore worker comparison and regression blockers。
