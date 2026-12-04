# SC-20261204-046 聊天响应清理错误优先级

北京时间2026-12-04 16:24:55 +08:00记录。第81轮起点f0e237179908cb26aa69941996c51a4d9ee08c1f，跟踪干净仅原.local/。已读规则计划日志，desktop/test/test-helpers/docs无嵌套规则，初始相关进程快照无构建/push残留；不代表全系统无孤儿。直接检查第80轮原始专项20/20、完整1391/1391、文档142/142及各exit0，不重跑。最终文档日志没有单独exit文件，不补造。实时ls-remote低速超时，随后GitHub API精确f0e2371确认，无待补推送。用户提供六组审计、6786种三块切分、错误路径/PATH修正及goal_verdict拒绝均为历史报告，不冒充本轮工具调用。

## 实际缺陷和修正

boundedChatFetch在读取/字节上限/UTF8/JSON出错后进入finally，原await reader.cancel()或releaseLock()再次抛错会覆盖先前错误。保留主错误是业务失败原因准确性的要求，不能把它称为历史第74/76轮超时根因。

先在原生产helper上加入五种read/size/utf8/json/success的受控reader测试及一个真实ReadableStream超限取消拒绝测试，原9total/3pass/6fail、99.39875ms、exit1。保留moss-r81-repro.log/exit。本次不是等价提取模型：失败测试直接调用现有boundedChatFetch。

修正只增加错误优先级记录：读取/解码/解析主错误优先；无主错误时cancel错误优先于release错误；仅release失败仍拒绝。每条已取得reader的路径仍await cancel实际settlement且releaseLock尝试一次。失败标志独立于抛出值，不依靠错误truthiness。未取得reader路径及非OK HTTP body.cancel行为不变；不吞掉成功读取后的清理错误、不新增重试。固定HTTPS端点、redirect:error、262144字节上限、默认关闭与显式配置、取消/close等待pending、事件身份/ACK均不改。

## 验证和限制

新专项30/30、288.826834ms、exit0，含两个release-only优先级测试、既有真实loopback部分HTTP响应cancel/close和配置/服务回归。受控gate证明cancel pending时结果不settle、release未调用；真实ReadableStream在gate期间仍锁定，拒绝settle后解锁并返回原超限错误。读取失败保留Error对象身份，JSON/UTF8类型及错误码保持；success+cancel+release双失败返回cancel错误。

本次真实流是内存ReadableStream；既有HTTP用本地loopback与合成凭据，不是供应商网络/真实语音业务验收。不能保证任意底层I/O硬取消、清理总能成功或一定时限结束；无超时/并发放宽。新的debug嵌入构建3.95s、exit0；WKWebView/完整默认回归后记。没有Rust/原生源码变化，既有Rust69/mac构建成功复用，不重复不相关构建。

## 未完成门槛

第74轮11失败1取消、第76轮3超时、长期稳定性/保留/断电恢复仍未闭环。B1–B8唤醒听写/默认Beam/受限浏览器/原Codex微信、参考视觉和完整桌面矩阵、真实配置加密历史迁移备份回滚生产单消费者、完整许可SDK版权NOTICE/MPL持久源码及20全文422审查历史缺口、最终来源签名公证更新信任release、付款手机实收/macOS正式安装/Windows独立构建封装真机全范围保留。T1未整体验收，完整新版未交付、未安装，release关闭。生产应用/真实配置/.local/未读未动。

### 第81轮实际结果

北京时间2026-12-04 16:27:02 +08:00记录。新debug3.95s/exit0；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0。文档143/143、376.995167ms/exit0。完整默认并发npm test 1400/1400、52540.459416ms、exit0，无失败取消跳过。最大行setup0/populate8/authenticate1879/over-limit5141/corrupt-over-limit5398/complete5511ms，worker online63/receipt3219/exit3234ms；仅本次观察，非历史根因闭环。未重试刷PASS/放宽期限/降低并发。

本地原始证据/private/tmp/moss-r81-repro.log/exit、related.log/exit、build.log/exit、webview.log/exit、docs.log/exit、full.log/exit。新修正仅sidecar聊天reader错误优先级与测试文档；原生产应用/真实配置及.local/未动。源码提交、普通push与精确远端结果另报；debug/WebView/loopback检查不是服务商、语音、视觉物理或完整产品验收。T1未整体验收，完整新版未交付、未安装，release关闭。
