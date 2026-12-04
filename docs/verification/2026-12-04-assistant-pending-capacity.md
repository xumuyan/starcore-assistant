# SC-20261204-066 先预约后执行的有界host准入

北京时间2026-12-04 20:28:47 +08:00读取专项结果。起点75ed59bdf089cfb9445360e354a8167518225e5b，跟踪干净/原.local/，实时远端精确一致；规则PLAN/log及src/test/test-helpers/docs嵌套规则检查，选定cargo/rustc/moss-host/git-remote无匹配（不泛化为所有进程）。100轮23/1519/162原始exit0及push0复用，最终文档538.741459ms区别较早483.596833ms；不重跑既有成功操作，不读.local/。

## 准入边界

有界输入分帧不能限制pending集合。原host每个line调用async业务后才track，持续listen/preview等可留下多个未结束工作。新增createAssistantPending，默认最多64个未settle操作；在调用operation前预留done，业务立即同步开始以保留原text/audio ownership，不引入串行队列。实际成功/失败settlement才删slot并resolve；包括falsy同步失败。stop阻止新准入，drain要求已stop并等待所有已预约done。溢出先stop、再一次onOverflow，拒绝执行超限callback（JSON.parse也不执行），不存额外排队工作。

host的line和reminder.tick使用同一准入门。溢出capacityFailed=true并沿用幂等shutdown：停止输入/准入、独立取消、等pending/dictation drain、释放ASR/存储、finish stdout，最终exit1。无自动重试、不新增配置开关、不发额外含输入内容的错误消息；不是成功ACK或工作rollback。计时器回调也占一slot；极密集合法命令在同一事件循环尚未settle亦可能超限并关闭连接，此为明确兼容性边界，正常并发不串行化。拒绝overflow控制命令时，shutdown仍执行原cancel步骤；不承诺收到其他业务命令等于执行。

## 负向与实际检查

test/assistant-pending-host.test.mjs复用broken-output hook：真实host/LocalASR exclusive队列/加密SQLite，合成ASR gate与IPC保活。一条listen阻塞后一次写65条listen；旧实现两个success/failure场景均没有在原3s轮询预算触发取消，2/2失败、6276.903459ms/exit1（原错误文案broken output response missing沿用helper，不是实际输出管道故障），/private/tmp/moss-r101-repro.log/.exit保留。

修复后必须cancel增加一次、未释放gate时无dispose/memoryclose且host活着；release后实际fixture-load恰64次、64个settled→ASRdisposed→memoryclosed、child1/signalnull。这个计数证实第65项未进入ASR，也证实仅取消不提前释放。共享gate释放后的后续load快速settle为人为条件，不是有效模型推理/供应商传输。4s watchdog/test5s/3s poll/65536byte总输出预算保持，清理仅owned child并等close后删fixture。IPC保活不是无IPC存活证据。

四项单元：2slot溢出一次/未调用额外work/drain逐项settle，先预留再同步重入溢出与drain，开放期间成功/同步throw undefined释放容量及未stop drain拒绝，非法limit拒绝。相关23/23、1391.002584ms/exit0（pending4+host2+input-failure4+host-input1+listening4+broken-output2+cancel3+drain3），/private/tmp/moss-r101-related.log/.exit保留。正常监听重启/配置失效与输入输出故障回归仍通过。

## 未闭环

64是操作数不是总字节/heap/RSS/CPU/输出缓冲/原生资源上限；单项可持有大内容，其他内部后台work由各自drain管理。总pending上限不解决永不settle、错误reporter自身失败、构造异常、外部截止或整壳父进程强杀协调。旧业务正常交互设备验收尚未执行，不能将该边界作为全产品可交付证明。未改原生源/T1嵌入依赖，复用89轮debug/WebView和已有native构建证据，不重复应用构建/安装；完整npm仍含Rust构建。历史97/74/76原因未确定，不覆盖原失败。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第101轮最终实际结果

北京时间2026-12-04 20:32:05 +08:00读取完整回归结果。相关23/23（1391.002584ms/0），文档163/163（532.108042ms/0）。完整默认并发npm test 1526/1526、102358.78375ms/exit0，无失败取消跳过；/private/tmp/moss-r101-full.log/.exit保留。旧实现2/2失败、6276.903459ms/1保留，未增加重试/预算或降低并发。完整回归包含Rust冷构建，不重复应用构建/安装。

操作数上限不是总资源或整壳真实语音验收，极密集合法命令也可能被失败退休；全目标与历史97/74/76缺口保留。diff check通过，最终文档和普通push/独立远端另报；无新goal_verdict调用/验收登记，用户提供记录只作为历史。
