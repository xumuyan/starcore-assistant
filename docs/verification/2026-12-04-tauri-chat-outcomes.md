# SC-20261204-047 聊天失败与请求完成状态

北京时间2026-12-04 16:41:05 +08:00记录。第82轮起点6953c31dd490a37f66b548f5cef405e1503c7276，跟踪干净，仅原.local/。已读根规则、PLAN与操作日志，相关desktop/test/test-helpers/docs无嵌套规则，相关进程快照无git-remote/probe/cargo/rustc；不代表全系统孤儿清理验收。不读.local/或生产配置。

## 复核和未同步提交

直接核对第81轮原始专项30/30、完整1400/1400、最终文档143/143、debug3.95s、两轮WKWebView与源不变PASS及各独立exit0，没有重复成功操作。用户提供34种独立组合/文件逐字节审计/脚本措辞和路径修正/goal_verdict拒绝是用户提供的历史审计，不冒充本轮执行。

实时ls-remote低速10秒失败；普通补推低速25秒失败exit128。检查实际结束后GitHub API精确f0e237179908cb26aa69941996c51a4d9ee08c1f。6953c31仍本地，未声称线上已更新；不强推。新批提交后的普通push/精确远端另记。

## 实际缺陷

旧AssistantService.text()捕获HTTP/响应解码/内容错误，发error及state:error事件，然后正常返回。新适配层将此正常返回直接传给请求层，导致completion.outcome为completed。原旧服务面向事件的行为不变，不能在旧生产服务上改变返回契约来掩盖问题。

新回归直接通过真实createRequestSession→createServiceAdapter→AssistantService→boundedChatFetch→加密SQLite链路，测试HTTP401、JSON、UTF8、262145字节超限、API error、无文本和成功响应。测试进程mock fetch返回真实Response，仅合成凭据和响应，未连接供应商。原实现11total/4pass/7fail，258.742292ms，exit1：六种失败响应与state:error后实际settle都误报completed。取消、close、成功及非致命error notice原已通过。

## 修正和边界

只改新service-adapter：每个text操作保留局部失败标志；已接受当前generation的state:error在调用外部sink前设置失败。仅error通知不设置失败，以保留可恢复/回退通知。等待service.text实际settlement后才对失败状态抛出固定isolated text failed；请求层据此形成failed。原始provider信息不传wire。finally清空局部标志，不影响下一次离线文本/配置/历史读取。

不在收到错误事件时提前释放pending，不把cancel/close当settlement；已发错误后取消仍由请求层给cancelled，close等待gate实际释放。旧服务原生拒绝仍原样进入失败路径；无原生/Rust/renderer/wire结构改变。不改变原3秒请求drain、500ms stop、5秒测试/child watchdog或默认并发，不加重试或网络fallback。不是第74/76轮历史超时根因闭环。操作抛错并不回滚已写入的用户历史。

## 验证

专项48/48、612.292875ms、exit0：新结果测试11项及既有聊天清理、真实loopback HTTP取消/close、适配层和请求层回归。六种失败均只有用户历史，成功才有assistant；逐个ACK事件、失败完成后历史读取和下一个离线文本仍成功且不额外联网。error wire仅session/request/revision/type/code，原始错误详情未泄露。pending gate证明state:error后activeRequest仍为1且completion为空，close不提前返回，cancel优先于failed；非致命notice不误报failed。

新debug构建嵌入当前sidecar4.52s、exit0。实际WKWebView和完整回归后记。无原生源码变化，既有Rust69/mac构建成功复用，不重复不相关构建。合成Response、受控服务gate、loopback与WebView内部按钮都不是真实供应商/物理键盘/视觉或真实语音验收。

## 完整交付门槛保留

T0–T4、B1–B8唤醒听写/默认Beam/受限浏览器/原Codex微信、参考视觉与完整桌面交互、真实配置加密历史迁移备份回滚生产单消费者、长期稳定性/保留断电恢复、第74轮11失败1取消和第76轮3超时、完整许可SDK版权NOTICE/MPL持久源码/历史20全文422审查缺口、最终构建来源签名公证更新信任、付款手机实收/macOS正式安装/Windows独立构建封装真机仍待验收。T1未整体验收，完整新版未交付、未安装，release关闭。没有新goal_verdict工具调用或验收登记成功声明。

### 第82轮实际结果

北京时间2026-12-04 16:43:22 +08:00之后记录（该时间是前次采样，不冒充完整回归结束时间）。新debug4.52s/exit0、实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。文档144/144、528.803375ms/exit0。完整默认并发npm test 1412/1412、59151.875375ms/exit0，无失败取消跳过；最大行setup0/populate24/authenticate2215/over-limit5322/corrupt-over-limit5441/complete5581ms，worker online99/receipt3015/exit3048ms。仅本次观察，不闭环历史失败。

原始证据/private/tmp/moss-r82-repro.log/exit、related.log/exit、build.log/exit、webview.log/exit、docs.log/exit、full.log/exit。实际供应商和真实语音/桌面/签名双平台等完整门槛不以这些检查替代。原生产应用/真实配置/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭。新提交普通push/精确远端另报，不把本地提交称为线上同步或部署。
