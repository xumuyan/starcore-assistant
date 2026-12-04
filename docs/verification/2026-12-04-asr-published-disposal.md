# SC-20261204-058 已发布ASR资源清理失败

北京时间2026-12-04 18:53:52 +08:00记录host结果；专项于18:53:17读取。起点1eb66938e402d881c8b511edb597c98b53aab647，跟踪干净/仅原.local/，规则PLAN/log及相关嵌套规则已查。选定git-remote/cargo/rustc/probe进程未发现，不泛化为全系统无孤儿。92轮64/2/1470/154原始log/exit0复核，实时ls-remote精确1eb66938e402d881c8b511edb597c98b53aab647成功，无发布积压，不重复既有成功测试/构建/push。用户审计/goal_verdict拒绝仅为历史，本轮无该工具调用。

## 缺陷与修复

LocalASR.#disposeNow原先按session.dispose→model.dispose→清空字段顺序直接调用，第一步抛错会跳过第二步并留下可能部分释放的缓存；model.dispose抛错也不清缓存。这影响外部dispose及load替换旧模型。SC050仅覆盖初始化尚未发布的局部资源，没有覆盖已发布pair。

本批只改src/assistant-asr.mjs私有同步清理：取出本地引用，先将session/model/path置null；独立尝试session和model清理，保留第一个异常，显式boolean区分“没有错误”和throw undefined。即便第二次也失败，第一错误优先。每个published pair在应用层各尝试一次，不对状态不明的原生free自动重试。原exclusive队列/借用PCM期间不dispose、缓存快路不变；load若旧cleanup失败，本次拒绝且不启动新模型创建，下一次显式load可重试新模型，队列不被拒绝毒化。

清空字段不等于原生资源成功释放；cleanup异常可能仍有原生残留。没有自动重试或证明原生free结束，没有改依赖内部dispose/deferFree；这些方法是现有同步接口，本批不支持任意异步dispose替身。下次显式load允许恢复不等于旧原生残留已排除。

## 红测与专项

新增test/assistant-asr-dispose-failure.test.mjs五项：已发布session失败/model失败/both失败/falsy throw undefined，及load切换时旧cleanup失败不得创建新模型、不得留下旧缓存、后续显式load可恢复。前四项直接受控对象，第五项registerHooks只替换transcribe-cpp。均运行实际LocalASR队列与私有清理，非原生故障注入。

旧实现5/5失败，86.220708ms/exit1；原始/private/tmp/moss-r93-repro.log/.exit保留，不以缺接口/timeout冒充实际缺陷。修复相关28/28、744.430125ms/exit0，无失败取消跳过，包含既有ASR lifecycle/load/native-invalid/readiness/host drain；原始r93-related.log/.exit。既有native-invalid测试运行安装的真实binding，但只覆盖无效模型，不把它当本次dispose异常的原生证明。

## 实际host分层验证

新增test/asr-dispose-host.test.mjs及test-helpers/asr-dispose-host-hook.mjs：实际host、LocalASR、监听就绪和真实加密SQLite，child-only registerHooks替换transcribe-cpp为合成模型/session。发送configure/listen后等实际capture true，再EOF；合成session.dispose输出marker并throw undefined。真实LocalASR仍调用model.dispose，实际ConversationMemory.close返回后marker，严格顺序session→model→memory，子进程实际code1/signalnull。1/1通过，154.173917ms/exit0（测试进程），原始r93-host.log/.exit。预期child1与测试exit0是不同层级；没有把错误退出写为成功业务退出。

该child没有IPC通道、无HTTP/模型推理/音频输入。这里只证明同步清理错误场景的顺序和真实进程结束，不泛化为无IPC异步drain保活或正常stdout flush保证。依赖对象是合成的，不能声称真机原生异常重现。固定3s响应/5ms轮询/4schild watchdog/5stest/65536byte stdout+stderr，白名单HOME/TMPDIR/PATH/state；失败只kill自己child，await close再删独立临时根。真实配置/.local/及私有模型音频未读未改，不是OS网络沙箱。

## 构建与全目标

无Rust/Swift源变化；LocalASR不在当前T1 service-bootstrap的禁用音频依赖中，复用89轮debug/WebView及既有native构建检查，不重复构建/安装。完整默认并发与文档结果后记，不以构建复用替代本批回归。真实模型/麦克风/原生free、整壳外部截止、供应商/Codex/提醒活动退出、永不settle/总资源上限和历史74/76根因仍待验收。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第93轮最终实际结果

北京时间2026-12-04 18:55:59 +08:00读取最终结果。相关28/28（744.430125ms/0），实际host1/1（154.173917ms/0，预期子进程1），文档155/155（486.600625ms/0），完整默认并发npm test 1477/1477（59643.373917ms/exit0），无失败取消跳过。原始/private/tmp/moss-r93-repro.log/.exit的5失败保留，related/host/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView及既有native检查不重复构建。diff check通过，最终文档及本批提交普通push另报。未安装，原配置/.local/未读未改。清理尝试不是原生free完成，T1未整体验收，完整新版未交付、未安装，release关闭；历史74与76根因及完整产品缺项仍待验收。
