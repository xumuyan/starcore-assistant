# SC-20261204-055 实际HTTP与host EOF

北京时间2026-12-04 18:25:26 +08:00记录专项结果。第90轮起点180ef1d16b2dcfe2fa4092e0e613c231025fc6ad，跟踪干净/原.local/；规则PLAN/log、src/test/test-helpers/docs嵌套规则及选定进程已查。直接核对89轮43/1453/151、debug5.97s/WebView及exit0，不重复成功测试构建。实时ls-remote精确180ef1d16b2dcfe2fa4092e0e613c231025fc6ad、exit0，未重复既有成功push。用户附带独立审计和goal_verdict拒绝是历史报告，本轮无该工具调用。

## 从ASR替身扩展到活动HTTP

没有修改生产代码。新增test/assistant-host-http-drain.test.mjs与child-only preload test-helpers/assistant-host-http-hook.mjs，实际启动assistant-host、AssistantService、relayChat、Node fetch、ConversationMemory/SQLite加密存储。两个场景在等待响应头、读取部分JSON响应体时关闭stdin；服务器只监听随机127.0.0.1端口。preload断言固定HTTPS供应商URL、POST、redirect:error和合成Bearer，然后只将目的地重定向至本机HTTP，调用真实fetch及response.json。

服务端headers场景不发送响应头；body场景发送JSON开头但不结束。客户端真正AbortError后，包装层用IPC控制的Promise刻意暂停返回，先输出fixture-aborted，放行时fixture-settled再抛原AbortError。这样同时验证真实传输取消与“已取消不等于调用已结束”：父进程观察fixture-aborted和服务端res close时，子进程未退出且没有ASR dispose或memory close。放行后严格事件顺序aborted→settled→实际LocalASR.dispose返回→实际ConversationMemory.close返回，实际子进程code0/signalnull。

LocalASR未替换，只包裹dispose原方法后插入marker；ASR从未加载模型或识别，故只覆盖空实例dispose，不是原生绑定/free验收。memory.close也在调用原方法后插marker，数据库真实关闭。EOF后没有message/speak/error/usage，只有一个HTTP请求，不重试；关闭后重新打开独立加密历史，恰好一条合成user消息，无assistant回复。

真实传输没有替换响应或手工制造AbortError，包装层仅重定向、观察、延迟错误返回。这不等同纯粹无钩子的生产退出：IPC故意维持在途Promise且自身也保活。服务端res close不代表TCP RST或全部内核资源已回收，客户端错误/调用settlement/进程exit三个证据分别记录。没有供应商HTTPS/TLS请求、真实钥匙/聊天内容/麦克风/付款，不能当远端可用性或整壳网络drain验收。

## 约束与清理

child白名单HOME/TMPDIR/PATH/CODEX_WEIXIN_STATE_DIR/MOSS_TEST_HTTP，临时0700根、不继承凭据/Node注入或真实HOME，不读.local/。这是测试隔离而非OS网络沙箱。固定3s响应/5ms轮询、4schild watchdog/5stest、总stdout+stderr65536bytes；完整行StringDecoder观察，stderr只计数。错误时仅kill自己child，await实际close，然后destroy自己server sockets/await server.close，最后删除临时根；fixture不能早于child settlement移除。原有超时和默认并发不变。

## 实际结果

新增2场景及89轮host drain3场景/88轮host listening4场景共同9/9通过，1126.136084ms/exit0，无失败取消跳过。/private/tmp/moss-r90-related.log与.exit。这里不是旧实现新缺陷复现；89轮原3失败继续保留。本批只补实际HTTP证据，生产源无变化，复用89轮debug/WebView及已有Rust/mac检查，不重复构建。完整回归与文档后记。

## 仍未验收

活动真实供应商HTTP/语音、Codex及提醒host退出、整壳外部Swift/Rust截止强杀、无IPC保活、stdout全flush、永不settle、原生free/模型推理、SIGKILL/断电和长期稳定性仍待验收；本批不关闭74/76根因。T0–T4/B1–B8/历史74与76轮失败/保留断电/真实迁移备份回滚生产单消费者/许可持久源码最终来源签名release/真实唤醒听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOSWindows全目标保留，新壳audio/Codex仍关闭。T1未整体验收，完整新版未交付、未安装。旧应用/真实配置不动，release关闭。

### 第90轮最终实际结果

北京时间2026-12-04 18:28:11 +08:00记录。专项9/9（1126.136084ms/0），文档152/152（660.878459ms/0），完整默认并发npm test 1456/1456（79910.942208ms/exit0），无失败取消跳过。原始/private/tmp/moss-r90-related.log/exit、docs.log/exit、full.log/exit保留。仅测试/文档变化，89轮debug/WebView及既有Rust/mac复用，没有重复构建/既有push。diff check通过，最终文档/提交/本批普通push另报。旧应用/.local/和真实配置未动，T1未整体验收，完整新版未交付、未安装，release关闭。本地HTTP成功不关闭74/76历史根因，不替代供应商、原生或整壳真实验收。
