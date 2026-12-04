# SC-20261204-061 退出取消异常不跳过drain

北京时间2026-12-04 19:22:43 +08:00读取专项结果。起点9e889cd186769f99a41070748abf12303fdb85ac跟踪干净/仅原.local/；规则PLAN/log及src/test/test-helpers/docs嵌套规则已查。选定git-remote/cargo/rustc/probe进程未发现，不泛化为全系统无孤儿。95轮22/1487/157原始log/exit0与push0核对复用，实时ls-remote精确9e889cd186769f99a41070748abf12303fdb85ac，无重复成功测试/构建/push。未读.local/、私人模型音频或真实配置。用户审计/goal_verdict拒绝属历史，本轮无该工具调用。

## 改动与边界

src/assistant-host.mjs原shutdown中dictation.cancel、taskStatus.close、assistant.cancel顺序直接调用；任一步同步throw会跳出shutdown，在实际工作未结束时由未捕获异常终止进程，跳过其余取消和等待/释放。本批将退出code提前到三步之前，分别try/catch各尝试一次，异常包括throw undefined都记录code1；原pending→dictation.drain→ASR dispose→memory.close→stdout finish顺序不变，不提前放弃等待、不重试失败取消。closing幂等守卫保持，不提高超时或改并发。

尝试取消不等于取消成功；某一步失败后相关工作仍可能继续，甚至永不settle，本批只保证后续独立步骤和等待不被该同步异常跳过。没有通用异常恢复框架，不覆盖构造期异常、任意异步cancel接口或dictation.drain自身异常，也不证明释放成功/取消效果/迟到业务事件全面抑制。外部Swift/Rust截止/强杀、总资源上限、stderr排空和历史74/76根因仍未闭环。

## 实际host故障注入

新增test/assistant-cancel-failure.test.mjs与test-helpers/assistant-cancel-failure-hook.mjs，复用SC060子进程hook的LocalASR exclusive门控load、真实dispose/SQLite close诊断。新的child-only hook在stdin end的prepend观察点标记退出，再分别于AssistantDictationHost.cancel、CodexTaskStatus.close或AssistantService.cancel调用前throw undefined；另外两步调用原方法。最后一步的finally用setImmediate发观察点，父进程验证三步尝试顺序dictation→tasks→assistant，门控load未结束前child活着且无dispose/close。IPC释放合成load后，严格settled→实际空ASR dispose返回→实际memory.close返回，child1/signalnull。未发真实音频/供应商请求，未导入私有模型。

原实现3/3失败317.564292ms/exit1，实际child1在门控工作settlement前提前退出，非timeout/缺接口；原始/private/tmp/moss-r96-repro.log/.exit保留。修复相关25/25、1392.310875ms/exit0，无失败取消跳过，包含新三场景及既有真实EPIPE/输出单位与延迟host/ASR dispose/host drain/HTTP/听写容量/监听检查；原始r96-related.log/.exit。预期child1与测试进程0分层，不写成业务成功退出。

这里使用真实host/LocalASR队列/加密存储，但取消错误和ASR load均为受控注入，不能声称真实系统故障、有效模型/麦克风或整壳验收。IPC本身保活，不证明noIPC drain。固定3s响应/5ms轮询/4schild watchdog/5stest/65536byte stdout+stderr，失败只kill自己child，await close再删fixture；白名单HOME/TMPDIR/PATH/state独立根，不是OS沙箱。复用hook中的输出错误观察存在但本测试不破坏stdout，不把它写为本轮EPIPE新证据。

## 构建及全目标

无Rust/Swift源或当前T1嵌入service-bootstrap依赖变化，复用89轮debug/WebView及既有native构建检查，不重复构建/安装。完整默认并发及文档结果后记，不以构建复用代替回归。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第96轮最终实际结果

北京时间2026-12-04 19:31:35 +08:00读取最终结果。相关25/25（1392.310875ms/0），文档158/158（427.192292ms/0），完整默认并发npm test 1491/1491（60354.373042ms/exit0），无失败取消跳过。原始/private/tmp/moss-r96-repro.log/.exit的3失败保留，related/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档和本批提交普通push另报。起点远端精确9e889cd已确认，无重复既有成功push。未安装，原配置/.local/未读未改。取消及ASR故障注入不证明真实模型/整壳退出，取消尝试不等于取消成功；T1未整体验收，完整新版未交付、未安装，release关闭。外部deadline、stuck与历史74/76根因及完整产品缺项仍待验收。
