# SC-20261204-060 stdout断连触发host退休

北京时间2026-12-04 19:16:01 +08:00读取专项结果。起点732fb529c0b5918549c226a58f69376227339195，跟踪干净/仅原.local/；根规则、PLAN/log、src/test/test-helpers/docs嵌套规则已查。选定git-remote/cargo/rustc/probe进程未发现，不泛化为全系统无孤儿。94轮19/2/1484/156原始log/exit0和push0核对复用，实时ls-remote精确732fb529c0b5918549c226a58f69376227339195，无重复成功测试/构建/push。未读取.local/、私有模型音频或真实配置。用户审计/goal_verdict拒绝属历史，本轮无该工具调用。

## 缺口与改动

SC059只在stdout error时标记outputFailed/停止emit，只有stdin EOF才开始退休；父端已无法接收输出但仍保持输入时，host继续准入工作并保持资源。本批src/assistant-host.mjs把原EOF逻辑命名为shutdown，EOF和stdout error调用同一路径。先设closing守卫，清定时器/停监听、取消听写/任务状态/服务，然后保持既有pending→dictation.drain→ASR dispose→memory.close→stdout finish→exit流程。outputFailed仍令最终exit1。重复EOF/error只进入一次，不改变原有并发准入到退休之前的行为。

stdin保持打开并不妨碍关闭逻辑开始；本批不主动destroy输入流，但closing拒绝所有后续line业务，退出最终仍process.exit。不会把取消当实际结束或跳过原生/网络等待。无新增超时、不提高既有测试预算、不重试失败工作。调用shutdown前的stdout error回调由正常Node异步stream error调度；构造期同步异常、pre-drain取消函数抛错仍不在本批覆盖内。

## 真实管道及受控ASR分层证据

新增test/assistant-broken-output.test.mjs、test-helpers/assistant-broken-output-hook.mjs。真实host、LocalASR的exclusive/dispose队列、监听控制、真实加密SQLite；仅load被child-only hook替换为门控合成工作，在exclusive内运行，迟到成功/失败两模式。stderr输出合成诊断，stdout协议仍由真实host写。

parent先configure/listen，收到fixture-load后销毁自己拥有的child.stdout读端并await close；发送activate令真实stdout.write遇到实际EPIPE，没有替换_write或伪造error事件。error钩子setImmediate提供生产监听器之后的观察点。此时stdin仍writableEnded=false。验证取消恰好多一次、child仍活、ASR dispose/memory close未发生；再发configure并等待stdin data的setImmediate观察点，确认已收到输入但configure调用总数仍1（不接受新工作）。IPC仅释放门控load，分别成功/拒绝；观察顺序settled→实际空ASR dispose返回→实际memory.close返回，child1/signalnull。实际管道断开不等于供应商网络故障/真实原生ASR。IPC本身保活，不声称noIPC异步退出证据或无hook真机验收。

旧实现2/2失败，244.87175ms/exit1；两项都实际cancel计数1而期望2（没有因输出断开开始退休），不是超时或缺接口。失败清理kill自己child、await close后删除fixture；失败变体没有假称资源优雅释放。原始/private/tmp/moss-r95-repro.log/.exit保留。

修复相关22/22、1127.142333ms/exit0，无失败取消跳过，包含新管道两场景、既有stdout单位/延迟host成功失败、ASR dispose失败、host drain/HTTP/听写HTTP容量/监听协议；原始r95-related.log/.exit。预期child1是错误退休结果，不写为成功业务退出。测试固定3s响应/5ms轮询/4schild watchdog/5stest/65536byte stdout+stderr，明确owned child cleanup，白名单HOME/TMPDIR/PATH/state独立根。无供应商网络、私有配置或OS沙箱声明。

## 边界与构建

本批只解决已观察stdout error后仍等stdin EOF的准入与退出缺口；无输出写入则可能尚未观察断连，单纯close无error未新增处理。永不settle的工作仍可持续等待，stdin不关闭仍有流/有限readline长度外的输入缓冲风险，不是总资源上限；外部Swift/Rust截止/强杀、stderr排空、构造及同步取消异常、父ACK/绘制/用户已读均未验收。历史74/76根因不因本批成功关闭。

无Rust/Swift源或当前T1嵌入service-bootstrap依赖变化，复用89轮debug/WebView及既有native构建检查，不重复构建/安装。完整默认并发/文档结果后记，不以构建复用代替本批回归。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第95轮最终实际结果

北京时间2026-12-04 19:18:21 +08:00读取最终结果。相关22/22（1127.142333ms/0），文档157/157（415.862916ms/0），完整默认并发npm test 1487/1487（61017.769166ms/exit0），无失败取消跳过。原始/private/tmp/moss-r95-repro.log/.exit的2失败保留，related/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档和本批提交普通push另报。起点远端精确732fb529已确认，无重复既有成功push。未安装，原配置/.local/未读未改。真实EPIPE与合成ASR门控分层记录，不证明整壳退出/原生释放；T1未整体验收，完整新版未交付、未安装，release关闭。外部deadline与历史74/76根因及完整产品缺项仍待验收。
