# SC-20261205-021：Codex观察器轮次绑定

起点9387e79af1b46086d4a6d2ef7cc4dfe0db57fe7a，跟踪工作区干净，原.local/未读。132原138/1877/194、debug7.40s/两轮实际合成WebView/push0/独立精确远端成功记录已读复用。本轮remote-before128低速10秒超时无新哈希，不否定132已确认同步，不重复推送。用户附审核为历史材料，不冒充本轮执行或成功goal_verdict登记。初次读取test/remote-store.test.mjs与src/service.mjs路径不存在，改查实际test/remote.test.mjs与src/desktop-watch.mjs调用点；未把不存在的文件计为本轮测试。

## 实现

observeRemoteRecord要求user/completion事件turn_id为非空字符串。按同thread查记录后，用户事件遇到已经使用的turnId直接保留现状，包括已完成或失败任务的重复事件；只能绑定尚未running且没有turnId、正文或摘要精确匹配的唯一候选。多个同文候选不猜最早任务。完成事件仍要求已记录turnId精确相同，不再以undefined/null/空值/数字作为完成身份。没有新增网络、重发或真实聊天读取。

## 实际测试

新增26项临时合成任务日志测试。旧首批22项10失败/12通过、219.464292ms/1；已有正常控制不冒充反例。相关121/121、675.904584ms/0，最终125/125、715.201792ms/0。原始/private/tmp/moss-r133-{red,related,related-final}.log/.exit。

覆盖undefined/null/空字符串/数字/对象完成及user编号；running不被同文事件改绑；mobile/mac-assistant同文候选歧义；重复事件不消费新任务；唯一正文/摘要任务在正确线程和turnId下完成或失败；pending/uncertain/终态不被改写；completed/failed旧turn重复事件不消费新任务；transport已绑定任务不改绑但仍可按精确turn完成；plaintext与digest混合候选共同判歧义。mac-assistant队列仍不保存text。相关回归包含实际remote.test、assistant-vault以及130–132投递/结算/回执测试。

## 限制与完整范围

轮次关联不是真实Codex或微信实收验收。相同正文歧义会保留未确认，需要更强来源身份/人工核对，不自动重发；正文/摘要唯一匹配不证明外部用户消息就是本次投递，尚无端到端clientUserMessageId绑定。同步读写不是跨进程事务；历史已污染重复绑定不自动修复。任务日志数量/输入事件大小限制、复合错误首因、async drain/永久阻塞仍未完成。取消不撤回已派发任务，观察到完成不证明微信已送达或资源物理释放。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 中断恢复与最终实际结果

第134/135轮先检查副作用：HEAD仍9387e79，六文件改动未提交，未见本批push/remote-final结果文件。第133轮后台全量已结束，复用已有成功检查，不重复执行。

- 默认并发npm test1904/1904、188172.146125ms/0，0失败/取消/跳过/todo，本批一次全量，预算不变（r133-full）。
- debug6.72s/0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r133-build/webview）。不是实际Codex/生产验收，未安装。
- 全量后仅文档及计划结果文字更新。实际源码的audio:false/codex:false/正式运行时/非macOS隔离阻塞仍在，不勾选整阶段完成。
- 提交后普通push及独立远端查询按实际输出核对，不预填成功。
