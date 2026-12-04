# SC-20261204-057 未结束听写润色的准入限制

北京时间2026-12-04 18:47:17 +08:00记录专项结果。起点a9e2bcfc1fe3c11bd43cdc6cb6ad8ecddfa7d8f2，跟踪干净/仅原.local/；规则、PLAN/log及src/test/test-helpers/docs嵌套规则已查，选定git-remote/cargo/rustc/probe进程未发现，不泛化为全系统无孤儿。91轮65/1463/153原始log/exit0核对复用，无重跑。实时ls-remote起初5023fd388090da80377e94c8d04374f2c123f60d；既有普通补推5023fd3..a9e2bcf退出0，随后独立ls-remote精确a9e2bcfc1fe3c11bd43cdc6cb6ad8ecddfa7d8f2成功，SC056已线上发布。未重复已成功push。用户附审计/goal_verdict拒绝仅为历史，本轮无该工具调用。

## 生产改动

只修改src/assistant-dictation.mjs中润色准入：若background非空，沿用已有“润色不可用，已保留本地识别原文”notice和本地结果路径，不创建新网络请求或新超时，不排队、不阻塞新录音。每服务最多一个未settle的润色工作，包括取消/超时后输掉race的旧work。已有同步track登记发生在下一个异步finish可继续之前，只有真实settlement才删除并恢复润色准入；abort意图、取消UI、超时都不释放名额。普通成功路径、默认关闭、密钥快照、取消不输出原文及10s超时fallback保持。

这是未结束润色操作数量上限，不是底层传输字节/时间/进程总内存/全局多服务上限。永不settle的旧工作仍可令EOF drain一直等待；新录音继续本地交付但不会润色。没有假装取消等于结束，没有强制释放原生资源，外部Swift/Rust强杀协调、stuck策略及泄漏诊断仍待验收。

## 验证

新增test/dictation-polish-capacity.test.mjs：fetch/body × cancel/timeout四场景。受控fetch忽略abort/门控body；旧finish及时结束且signal已abort，连续4次新听写只产生本地原文及各一次notice、不发新HTTP，background.size保持1。旧work迟到reject后drain结束、size=0、无迟到事件，第6次可重新润色且网络calls总2。timeout由测试AbortController触发，断言既有10000ms参数；不是实际等10秒或网络沙箱。finally释放gate/取消/drain，不遗留自己门控工作。

在旧生产实现上运行该测试4/4失败，74.948208ms/exit1，实际calls=2而期望1，原因是第二请求已发起，不是缺接口或timeout。原始/private/tmp/moss-r92-repro.log/.exit保留。修复相关64/64（458.988833ms/exit0），包含既有dictation/drain/host gate/host HTTP，不重复旧成功的未修改整轮操作。

新增test/dictation-host-capacity.test.mjs使用既有child-only HTTP钩子：真实host/DictationService/polishSpeech/fetch/response.json/加密SQLite，ASR load/transcribe合成。两个场景等待headers/读取partial body，发送dictationCancel，真实AbortError及server res close后包装层等待IPC release。旧请求仍未settle时启动新UUID录音、chunk、finish，新请求输出准确本地文本和一次notice；HTTP请求计数仍1。随后EOF，ASR dispose/数据库close尚未发生；释放旧wrapper后严格aborted→settled→空实例ASR dispose→实际memory.close，实际code0/signalnull。重开独立加密history为空，无迟到消息/听写结果。2/2通过（392.225ms/0），原始/private/tmp/moss-r92-host.log/.exit。

这两项实际子进程测试不是供应商HTTPS/TLS或真实模型/麦克风验收，IPC人为延迟与保活，server close不是TCP RST/内核资源全回收证明。钩子仅将校验过的固定DeepSeek URL/POST/redirect:error/合成Bearer重定向随机127.0.0.1。白名单环境及独立临时根，不访问真实凭据/原配置/.local/。固定3s响应/5ms轮询/4schild watchdog/5stest/65536bytes输出预算；失败仅kill自己child，await close后关server再删除fixture，不更改旧预算/默认并发。

## 构建与整体验收边界

无原生源变化，修改dictation不在当前T1嵌入service-bootstrap依赖中，复用89轮debug/WebView和已有native检查，不重复构建/安装。完整默认并发与文档结果后记，不能用构建复用替代本批回归。真实供应商/原生释放/整壳活动任务退出、noIPC保活、stdout flush、外部截止及历史74/76根因仍未验收。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第92轮最终实际结果

北京时间2026-12-04 18:49:31 +08:00读取最终结果。相关64/64（458.988833ms/0），新增实际host2/2（392.225ms/0），文档154/154（403.334291ms/0），完整默认并发npm test 1470/1470（56389.064875ms/exit0），无失败取消跳过。/private/tmp/moss-r92-repro.log/.exit的4失败保留，related/host/docs/full.log/.exit原始记录保留。无原生源或T1嵌入依赖变化，复用89轮debug/WebView和既有native，不重复构建。diff check通过；最终文档、本批提交/普通push另报。SC056普通补推成功并独立远端精确确认a9e2bcf，本批发布不能预写成功。未安装，真实数据/.local/未读未改，T1未整体验收，完整新版未交付、未安装，release关闭。操作数量上限不关闭stuck/总内存/外部强杀/历史74与76根因或完整产品缺项。
