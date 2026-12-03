# SC-20261204-001 本机真实HTTP部分响应取消与关闭

## 续接与远端

第34轮首先检查上轮被询问打断后的副作用：HEAD仍6f5ec6601a03e5dff40692dd0fd195fb72c48635，035测试诊断及日志未提交。已读AGENTS/PLAN/operatelog、查无适用嵌套规则；核实原/tmp/moss-r33-full.log1183/1183和final-docs.log96/96及git diff --check，不重复已成功测试或构建。完成035本地提交6ff1b99979b07692abef380741506cf2c6cd625b。先只读确认远端e6ea581，再普通push成功e6ea581..6ff1b99，随后ls-remote精确确认6ff1b99979b07692abef380741506cf2c6cd625b。因此033/034/035已上线，不再沿用“待补推”作为当前状态；历史日志保持当时事实。

## 范围

本批产品源不变，新增test/desktop-chat-drain.test.mjs：仅本进程把经过产品固定HTTPS端点检查的fetch分派到127.0.0.1随机端口HTTP服务器。真实Node fetch/ReadableStream/TCP与真实AssistantService、boundedChatFetch、加密数据库链路，不读取实际密钥/聊天或发送外部请求。只使用synthetic-loopback-only合成标识。该标识不送往提供商，HTTP监听仅回环。

服务器发送200及不完整JSON，保持响应未结束。测试等真实reader.read开始后取消或close，不是只测试尚未提交的请求。分别检查：
- 原fetch信号从未取消变为已取消，网络请求恰好1次；cancel期间仍禁止重入与配置；close保持同一Promise、draining及network=false。
- 取消意图同步返回时DB还没close；await实际文本操作结束，观测服务端响应close/销毁。cancel排空后DB仍打开、可显式关网络及读历史；close排空后DB关闭。
- 取消过程无助手消息，历史只含已提交用户输入；数据库无合成原文；无重试或第二次网络请求。
- 测试收尾先销毁自有服务器socket防失败悬挂，再await adapter.close与server.close，最后删除临时目录及恢复模块包装。不结束其他进程、不修改权限或全局环境。

测试通过真实方法包装观测memory.close及reader.read，并不mock异步服务操作或用延时假设排空。每项5秒是新网络夹具的失败保护，不改变任何产品3秒IPC/500ms停止/10秒恢复监督/15秒最大行限制。未接Rust停止路径，因此不证明500ms内真实网络排空，也不证明WebView关闭、音频排空或提供商付费请求成功。服务端close被单独等待，不声称adapter.close本身会等待远端服务器知道断连。没有测试网络系统I/O永久卡死/所有异常路径。

## 验证

/tmp/moss-r34-related.log16/16、731.755667ms，包括2项新真实HTTP测试（330.711833ms/66.57875ms）与原聊天边界、服务适配测试。无产品/原生代码改动，不重复成功Rust/Tauri/WebView/Mac构建或安装。完整回归另记。

## 未完成目标

T1未整体验收，完整新版未交付、未安装。第32轮独立1178通过/1监督期限失败（worker exit10141ms）仍有效，035/本批通过不等于根因修复。完整范围继续包括后台长期稳定功耗、异常I/O取消退出残留治理；旧配置加密历史迁移回滚、生产单消费者、可信运行时许可；真实聊天提供商、唤醒连续ASR播报恢复监听；右Ctrl实际听写安全写入复制回退Esc跨应用焦点权限互斥；统一历史设置项目Codex原聊天交接微信默认Beam完成弹框及默认关闭受限浏览器语音；参考动效托盘穿透多DPI/Spaces睡眠性能；付款真实页面手机实收焦点；macOS正式签名公证授权安装回滚和Windows构建打包真机。无外部付费调用、真实配置数据权限改动或生产替换，不恢复移除工作台导航。

## 完整回归未通过

相关含文档99/99、854.102542ms（/tmp/moss-r34-docs.log）。完整回归/tmp/moss-r34-full.log1186项：1185通过、0失败、1取消，100071.398167ms；最大行15041.926542ms触发原15秒外层test timed out after 15000ms，不是10秒监督器错误。累计populate86/authenticate6211ms；worker online206/sample8001/loop8001（active7876/idle0ms）、CPU8007（user655/system39ms）/exit8740ms，无receipt/over-limit/complete。内部唯一部分样本sqlite33004次/1097ms、crypto164970次/1674ms、yield642次/3275ms，不能外推剩余记录耗时或证明根因。新真实HTTP两项在完整默认并发下通过（892.579583/101.483917ms），不代表完整回归通过。

保留原预算并发及失败，不重跑求PASS。/tmp/moss-r34-final-processes.txt成功快照未见本任务probe/编译器/Git远程进程，未结束既有服务或修改系统配置。该批是带未解决回归失败的检查点，不是已验收交付；下一步须解决恢复全负载期限同时保留真实网络检查，不以测试新通过收缩完整范围。
