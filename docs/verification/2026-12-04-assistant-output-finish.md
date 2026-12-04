# SC-20261204-059 host退出等待stdout完成

北京时间2026-12-04 19:09:10 +08:00读取专项结果。起点06df025dd58faa12d05626cf5295c8ddd9aea66f，跟踪干净/仅原.local/；根规则、PLAN/log、相关目录嵌套规则核对，选定git-remote/cargo/rustc/probe进程未发现，不泛化为全系统无孤儿。93轮28/1/1477/155原始log/exit0核对复用，失败push128低速超时保留。实时ls-remote最初1eb66938e402d881c8b511edb597c98b53aab647；普通补推1eb6693..06df025退出0，独立ls-remote精确06df025dd58faa12d05626cf5295c8ddd9aea66f成功，SC058已线上发布。未重复已成功操作，未读取.local/或私人模型/配置。用户审计/goal_verdict拒绝为历史，本轮无该工具调用。

## 改动

src/assistant-host.mjs在既有停止准入、取消、等待pending/听写drain、ASR dispose、memory.close后，新增等待finishAssistantOutput(process.stdout)，保持引用keepalive直到输出完成；失败或此前stdout error均令最终exit1。安装stdout error监听，记录失败并停止后续emit，避免未处理EPIPE直接跳过拥有的工作/资源清理。不改变输入并发、取消语义、原有资源等待顺序。

新增src/assistant-output.mjs用node:stream/promises.finished({readable:false,cleanup:true})在end之前注册完成观察；end后等待finish或错误/提前close，监听清理。end同步throw仍观察completion后续拒绝而保留原错。本接口仅在停止所有生产者后使用，不是通用可重启输出，end之后不能继续业务emit。完成只代表Node writable结束，不是父进程ACK、UI绘制或用户阅读；stderr没有加入这一协议输出等待，最终仍process.exit。外部Swift/Rust退出截止未协调；永不完成的写入可无限等待，外部强杀可能丢失数据。没有通过增加旧测试预算掩盖延迟。

## 原实现与修复测试

新增test/assistant-host-output.test.mjs及test-helpers/assistant-output-hook.mjs：实际host、实际无模型LocalASR dispose、实际加密SQLite关闭，child-only钩子在memory.close返回后延迟stdout._write回调30ms（unref定时器），发一条合成UTF8含emoji行。没有IPC通道。原生产host立即exit0，父进程收到的fixture行实际为空，1/1失败162.133542ms/exit1；这是真实子进程+受控底层写入延迟，不是自然管道拥堵重现，不能宣称自然EPIPE重现。原始/private/tmp/moss-r94-repro.log/.exit保留。

修复后相关19/19（1110.149ms/exit0）：四个Writable单位场景（门控write成功/失败、premature close、已失败destination）及当时一个host成功场景、既有ASR dispose/host drain/实际HTTP/听写容量/监听协议。单位测试等待callback而非write返回值，保留原错误、检查finished监听移除。随后补充host错误路径并执行变更后的两场景2/2（281.270375ms/exit0），不是重复不变成功测试：成功时完整合成结束行且child0；失败时受控callback EPIPE、无完成行、child1/signalnull，stderr memory-close marker各一次证明实际close调用返回。两项无IPC，证明此受控延迟等待期间keepalive足够，不泛化为供应商/原生推理/整壳所有异步保活。既有host关闭资源严格顺序保持通过。

host测试固定3s响应/5ms轮询/4schild watchdog/5stest/65536byte stdout+stderr；失败只kill自己child、await close再删fixture。白名单环境和独立临时根，无网络供应商/私有配置，不是OS沙箱。原始r94-related.log/.exit及r94-host-final.log/.exit。错误退出不是成功业务退出，测试进程0与预期child1分层记录。

## 构建与验收

无Rust/Swift源改动；assistant-host/output不在当前T1嵌入service-bootstrap依赖中，复用89轮debug/WebView及既有native构建检查，无重复构建或安装。完整默认并发和文档结果后记，不能用构建复用替代本批回归。未新增stdout总量控制/ACK或全局失败自动关闭策略（管道先坏时仍等stdin EOF）；同步pre-drain异常、外部deadline/stuck请求/原生残留与历史74/76根因未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第94轮最终实际结果

北京时间2026-12-04 19:11:27 +08:00读取最终结果。相关19/19（1110.149ms/0），补充后host2/2（281.270375ms/0，预期子进程0/1），文档156/156（413.848458ms/0），完整默认并发npm test 1484/1484（58047.201542ms/exit0），无失败取消跳过。原始/private/tmp/moss-r94-repro.log/.exit的1失败保留，related/host-final/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档和本批提交普通push另报。SC058普通补推0且独立远端精确06df025已确认；本批发布不可预写成功。未安装，原配置/.local/未读未改。stdout完成不是ACK/绘制/已读，T1未整体验收，完整新版未交付、未安装，release关闭；外部deadline与历史74/76根因及完整产品缺项仍待验收。
