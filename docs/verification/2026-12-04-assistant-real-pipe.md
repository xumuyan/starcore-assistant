# SC-20261204-069 生产字节预算的真实管道背压检查

北京时间2026-12-04 21:12:11 +08:00读取专项。起点87a0645065049cdb95d33a65d64a83ff98d9f8e6，跟踪干净/仅原.local/，未读取。读取根规则PLAN/log，检查相关目录无嵌套规则。复用103原始23/1539/165 exit0，最终文档423.090375ms区别正文516.794625ms，旧push128保留。未重复103成功产品测试；用户附审计解析错误是历史资料，未冒充本轮执行。选定cargo/rustc/moss-host/git-remote无匹配不是全进程清理证明。

本轮初始实时远端r104-remote-initial exit128（curl28/expected flush），此前没有成功的103push，补做普通push同样128/15s低速；没有成功推送可重复。远端未确认，不记录线上更新。

## 实际检查

新增test-helpers/assistant-real-pipe.mjs直接使用生产createAssistantOutputBudget默认32 MiB与finishAssistantOutput。使用独立Node和真实stdout管道，无IPC、无_write或Writable替换、无预算注入、无模型/私钥/真实配置或业务数据。合成每条64KiB文本，JSON换行一并计费；一次同步循环直到writer拒绝，记录accepted、pending、writableLength与一次失败回调。不设process.exit，完成后销毁仅fixture stdin并自然退出。

父进程在blocked及通过stdin请求的probe两个检查点都未添加stdout data/readable监听，要求未finish、pending/writable非零且≤32MiB、失败一次、accepted不再增加、子进程未exit；然后才订阅真实stdout恢复读取。按chunk统计字节与换行，不累积32MiB文本；要求接收字节等于accepted×完整行字节数（31MiB以上且≤32MiB），行数等于accepted，finished记录pending/writable归零、失败仍一次、child0/signalnull。stdin只请求第二次诊断，不是释放生产Promise的IPC门控。

相关16/16、620.229458ms/exit0，真实管道测试524.764209ms；r104-related.log/.exit。构成真实管道1+budget5+finish4+budget-host2+terminal-host4。实际4s watchdog/5s test/3s polling不变；stderr诊断限65536字节，stdout按期望接纳字节上限流式计数（本测试目的需要约32MiB，不能谎称总输出65536）。没有全局串行化或重试。本批新增测试，不修改生产代码；未强行制作旧实现失败，因为已有预算实现通过此项新覆盖。

## 边界

父主动不读形成真实操作系统管道背压，不是意外设备故障；这只验证独立生产writer/finish helper，不等价于完整host/ASR/供应商/整壳。write callback与finished不是父ACK；本测试另在父端计数字节和行，未对每个payload字节做内容散列，不能宣称全内容完整性。无RSS/heap/内核缓冲/CPU测量；两个检查点不是长期稳定性。永久不读取/卡死工作退出策略仍未验收，测试最终主动恢复读取。保留历史97/74/76因果缺口。测试未涉及原生/T1嵌入代码，复用已有构建，不重建安装；完整npm仍可能含Rust构建。完整回归/文档后记。

完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。

### 第104轮最终实际结果

北京时间2026-12-04 21:15:11 +08:00读取完整回归。相关16/16、620.229458ms/0；文档166/166、526.194334ms/0。完整默认并发npm test 1541/1541、87544.262333ms/exit0，无失败取消跳过，r104-full.log/.exit保留。仅运行一次完整回归，未重复已成功的103操作。完整npm包含Rust构建，不代替应用构建安装；本批测试/文档改动未触发原生重建。

总资源/永久阻塞退出/整壳真实语音及完整发行仍未验收，未缩小目标。diff check通过；最终文档/本批push/独立远端另报，先前查询与补推128保留。没有本轮goal_verdict调用或成功登记。
