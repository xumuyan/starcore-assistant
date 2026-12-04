# SC-20261204-054 host EOF等待操作settlement

北京时间2026-12-04 18:16:43 +08:00为初步结果记录时间，本文落盘稍后。第89轮起点9fcb5d9b009f690962148672da4ff0f0aa1d25a7，跟踪干净/原.local/，规则PLAN/log及src/test/test-helpers/docs嵌套规则和选定进程已查。核对88轮原始20/1447/150及exit0，不重复既有成功测试构建。用户所附独立审计及goal_verdict拒绝为历史报告，本轮无该工具调用。

## 发布

起始实时API7369a5e，普通push7369a5e..9fcb5d9成功exit0。其后ls-remote低速10s失败128，独立实时GitHub API精确9fcb5d9b009f690962148672da4ff0f0aa1d25a7，SC053已上线。非产品安装，新批提交另报。

## 生产修复

实际host以前stdin close立即cancel、memory.close、process.exit(0)，既不等待输入异步操作也不dispose ASR。现在保留输入同步所有权/并发分发，不串行全部输入；track已接收输入及定时提醒返回的Promise。EOF先封闭入口/停tick/listening=false/cancel，再等待pending快照全部settled，之后await asr.dispose，最后关闭memory并退出。取消使generation过期，不冒充操作已经完成。新增引用timer仅保持Node等待（Promise本身不能保活），不作延时完成或重试；收尾清除。dispose拒绝仍尝试memory.close，退出1，关闭存储失败也退出1。正常退出0。现有process.exit仍保留在收尾末尾，未声称所有stdout已flush或自然无强制退出。

CompletionVoiceReminder.tick返回既有announce Promise链，catch吞掉提醒错误和finally清announcing保持原行为，host因此可跟踪提醒实际settlement；增加成功/失败两个受控Promise测试。无新配置、网络权限、默认开关或原生改动。

## 实际子进程证据

test/assistant-host-drain.test.mjs实际启动assistant-host，通过stdin配置监听/音频，只有ASR模块由child-only registerHooks替换；原ConversationMemory.close调用后插入观测marker，真实SQLite仍关闭。IPC可控load/transcribe/dispose；EOF后setImmediate marker确保检查位于close处理之后。3场景：pending load、pending transcribe、dispose failure。pending时无memory close或dispose；操作settled才出现dispose；dispose pending时memory仍未关闭；释放后memory.close恰好一次，子进程close code0/0/1且signalnull；EOF后没有迟到asr/message/speak/capture true。ASR为替身，不验证实际LocalASR队列、原生free或真实语音识别。

原实现3/3失败（464.460042ms/exit1），均实际观察到退出code0早于预期settlement检查，不是等待超时或真实原生崩溃复现。修复初步专项41/41（1320.891542ms/0）；补Promise保活与提醒settlement测试后相关43/43（1137.450208ms/0）。固定3s响应/5ms poll、4s子进程watchdog/5s测试、总输出65536bytes。未改变既有时限/并发；stderr仅计数，不提交原始路径载荷。白名单HOME/TMPDIR/PATH/STATE根，0700临时目录/0600存在性合成模型，未读取真实模型/音频/凭据/.local/。不是OS网络沙箱。失败只kill自有child，等实际close后移除fixture。SC053替身新增dispose以符合实际接口。

## 边界与未验收

没有用kill/超时充当排空完成；若底层永不settle，host保持等待，不保证有限退出。外部Swift/Rust宿主可能在自己的截止时间后强杀，本批未验证。仅load/transcribe/dispose分支有实际host过程证据；活动HTTP/Codex/提醒的host EOF、物理麦克风、原生free结束、Windows、突然断电/SIGKILL尚未验收。提醒单元证据不是host真实网络音频验收。保活代码存在，IPC子进程测试自身也保活，不声称独立证明无IPC时保活。

生产JS变化需完整回归；提醒模块由AssistantService导入，重建debug sidecar并跑真实WebView。无原生源变化，不重复既有Rust/mac检查；不能把debug当安装。

T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。旧应用真实配置未改，release关闭。局部退出修复不关闭74/76历史稳定性根因或整体验收。

### 第89轮实际最终结果

北京时间2026-12-04 18:20:49 +08:00记录。相关43/43（1137.450208ms/0）、文档151/151（549.820667ms/0），完整默认并发npm test 1453/1453（80761.21625ms/exit0），无失败取消跳过。新npm run build:desktop:check debug5.97s/exit0；真实WKWebView两次start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。这是嵌入提醒模块变化后的回归，不是新壳真实音频或本次host EOF原生推理验收。未改Rust/Swift源，复用原生检查，不重复既有成功操作。

原始/private/tmp/moss-r89-repro.log/exit、related.log/exit、related2.log/exit、docs.log/exit、build.log/exit、webview.log/exit、full.log/exit均保留。原3失败不覆盖；debug/模拟/子进程证据分别记录。diff check通过。SC053补推普通成功/API精确已确认；新批提交及推送另报。旧应用/.local/与真实配置未改，T1未整体验收，完整新版未交付、未安装，release关闭。
