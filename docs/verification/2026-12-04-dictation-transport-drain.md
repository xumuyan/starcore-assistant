# SC-20261204-056 听写取消与底层传输drain

北京时间2026-12-04 18:32:50 +08:00记录专项。起点5023fd388090da80377e94c8d04374f2c123f60d，跟踪干净/仅原.local/，规则PLAN/log及相关路径无嵌套规则已查。选定git-remote/cargo/rustc/probe进程未发现，不泛化为系统无孤儿。90轮9/1456/152原始log/exit0复核，实时ls-remote精确5023fd3/0，不重复成功测试/构建/push，不读取.local/。用户审计与goal_verdict拒绝仅为历史材料，本轮无该工具调用。

## 缺口与兼容性

DictationService.abortable用Promise.race维持取消/10s超时后的UI即时响应；但输掉race的polishSpeech可能还在fetch或response.json里。host等待dictationFinish并不等于等待其底层传输，因此SC054的pending集合不足以覆盖听写润色；SC055只验证assistant聊天，不覆盖此处。

保持现有用户取消无fallback、超时保留原文、10s预算与默认关闭不变。abortable在启动work后同步登记完整polishSpeech Promise；拒绝被吞掉仅用于追踪settlement，不改变race原有错误处理。DictationService.background Set在实际settle时删除；新增drain等待ASR tail与所有后台润色。AssistantDictationHost转发drain。实际host先关闭入口/取消并等待已接收dispatcher，再await dictation.drain，之后ASR dispose/memory.close/process.exit。不把取消当完成，不做重试/弱化断言/延长旧deadline。

drain要求调用者先停止入口；不是通用的并发准入关闭API。底层永不settle仍会一直等待，外部Swift/Rust既有强杀截止未改；Set可能因多个不settle的历史润色而增长，资源上限/卡住策略未解决。没有声称这个改动解决native free、stdout flush、所有资源释放或历史74/76超时。

## 测试与实际复现

新增test/dictation-drain.test.mjs四项fetch/body × 成功/失败迟到settlement。受控fetch忽略abort，cancel后finish仍及时返回且active=false，drain不得提前完成；放行或拒绝后完成且无迟到result/notice/error。初始4/4失败，116.786208ms/exit1，原因精确为service.drain is not a function，是缺失接口的红测，不冒充旧host实际早退复现。

另新增test/dictation-host-http-drain.test.mjs与test-helpers/dictation-host-http-hook.mjs，实际host、DictationService、polishSpeech、fetch、response.json、loopback HTTP、真实加密SQLite。ASR的load/transcribe是合成替身，不加载有效模型。实际DeepSeek固定URL、POST/redirect:error与合成Bearer在child-only preload校验后只重定向127.0.0.1。等待headers/读取partial body两个阶段EOF，真实AbortError后IPC门控包装层返回；父观察abort和server res close后，ASR dispose/memory.close必须尚未发生；放行后strict事件aborted→settled→实际空实例ASR dispose返回→实际memory.close返回，child实际exit0/signalnull。独立重开加密history为空：听写不会写聊天记录；仅一个HTTP请求，无迟到dictationResult/Notice/Error/message/speak/usage。

在修复专项通过后，临时只移除host await dictation.drain接线运行这两个场景，2/2失败，483.894708ms/exit1，观测到资源提前释放（actual true/expected false），不是超时。finally恢复host文件，未提交缺陷版本。该复现验证旧退出接线但保留新增内部追踪，不描述为整个旧commit运行。原始/private/tmp/moss-r91-host-repro.log/.exit与r91-repro.log/.exit保留。修复专项65/65，1300.501917ms/exit0，无失败取消跳过（包括既有听写、host gate、ASR drain和assistant HTTP）。无重复执行未改的成功操作；负向变体是单独因果检查。

固定3s轮询响应/5ms间隔/4schild watchdog/5stest/65536byte stdout+stderr上限；只kill自己的child，await实际close后再关自己server及删除临时根。白名单隔离HOME/TMPDIR/PATH/state/endpoint；不访问真实凭据/私有模型/音频。不是OS网络沙箱。包装层人为延迟、IPC自己保活，不是无hook/noIPC生产退出或供应商HTTPS/TLS证据；server close不是TCP RST证明。ASR替身与空实例dispose不证明原生释放。

## 验证分层与剩余工作

本批无Rust/Swift源变化，host与dictation模块不在当前T1 service-adapter/service-bootstrap嵌入依赖中，沿用89轮debug/WebView及已有native检查，不重复构建。实际子进程/模拟单元/构建复用分开记录；完整默认并发与文档结果后记。没有安装或触碰旧应用、原配置、.local/。真实供应商HTTP/Codex/提醒、有效模型麦克风及整壳外部截止协调待验收。T0–T4/B1–B8完整桌面与视觉/真实唤醒连续对话听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false；release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第91轮最终实际结果

北京时间2026-12-04 18:41:14 +08:00读取最终结果。相关65/65（1300.501917ms/0）；文档153/153（440.900167ms/0）；完整默认并发npm test 1463/1463（59563.629166ms/exit0），无失败取消跳过。原始/private/tmp/moss-r91-related.log/.exit、docs.log/.exit、full.log/.exit保留；缺接口4失败及旧host接线变体2失败保留，不覆盖。无原生源及T1嵌入模块变化，复用89轮debug/WebView与既有native检查；没有重跑未变更成功构建。diff check通过，最终文档/本批提交普通推送另报。未安装，真实配置与.local/未动，T1未整体验收，完整新版未交付、未安装，release关闭。真实模型/供应商/桌面/Windows及历史74/76仍待验收。
