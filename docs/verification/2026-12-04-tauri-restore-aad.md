# SC-20261204-035 恢复 AAD 局部缓冲

北京时间2026-12-04 11:06:40 +08:00记录，第68轮起点69232122e916feeaaefbe1db6559865827d597b7。跟踪干净/仅原.local/，规则/PLAN/log已读，无嵌套规则及相关进程残留。复核第67轮独立139/139、1170.335083ms及完整1326通过/1取消、110421.093542ms、exit1原日志，不重复生成687文件审查包或重跑旧成功验证。

## 动机与变更

原最大行失败：authenticate4228ms、worker receipt9722/exit9771ms、over-limit14325ms、corrupt-over-limit14665ms、无complete，整项15058.690042ms超过15秒。不是worker未退出，也不是10秒supervisor到期证据。历史根因仍开放；不增加期限、不串行化默认并发、不移除后续过限/坏行检查。

逐行检查发现`Buffer.from(jarvis/v1/message/${rowId})`每行创建完整AAD字节及Buffer。新增restore-aad.mjs的createRestoreAAD，每次validateRetainedSession单独分配33字节（17字节固定前缀+16位安全整数）和16个固定视图；每行只把合法正安全整数的十进制字符串写入后缀，返回相应预建视图。长度缩短不暴露上次尾部；不跨验证共享，不缓存数据库ID或明文。保留原正安全整数检查，helper另行拒绝无效输入。

Node Decipheriv.setAAD同步消费字节；视图只用于当前调用，不允许外部异步实现保留后续使用。每行独立GCM上下文、不变AAD字节和IV/tag范围；cipher.final认证成功后才JSON.parse、原CASE扫描/数组投影/KeyObject/字节范围/所有大小与时间限制/取消及实际exit所有权均不变。没有改LocalVault、旧数据格式或测试期限。

局限：仍分配十进制字符串，不能声称零分配/全流程零拷贝/整体低内存；局部AAD不是秘密，不是安全擦除方案。扫描仍受调度/文件I/O影响；微基准不是历史故障根因证据，后续一次PASS也不关闭稳定性。

## 验证

- 相关31/31、3656.826584ms（/tmp/moss-r68-related.log）。新增4项覆盖1..50000逐个字节、十进制边界/长度增长与缩短/MAX_SAFE_INTEGER/非法ID、每位长度视图复用/每次验证独立、真实Node GCM在覆盖scratch后仍正确认证、真实SQLite稀疏高ID/逐行final顺序、错误AAD拒绝/原文件与key不变。旧key/array/exactview/坏tag/GCM-before-parse/splitUTF8/bounds/worker测试保留。
- 500000次单独AAD构造微基准（旧→新→新→旧）：150.11275/46.247792/38.538917/171.388375ms，checksum累加匹配；/tmp/moss-r68-aad-bench.mjs/log。仅构造路径比较，非完整恢复/CPU/RSS/功耗或故障根因结论。
- 初始ls-remote查询低速超时10秒，exit128（/tmp/moss-r68-remote-before.txt）；未因此重复已成功push。提交后普通push与远端核对另记。
- 原生测试/重嵌入debug构建/WebView/完整回归另记。本批不安装/替换生产应用，不读取真实聊天配置或.local/。无物理点击/语音/权限/真实业务验收。

## 完整目标

20native许可全文、422项法律审查/SDK版权NOTICE/MPL持久源码分发、正式签名公证/最终构建来源/更新信任/release、历史恢复WAL/playback configured/ENOENT/ACK稳定性、迁移回滚/生产单消费者、真实唤醒ASR播报右Ctrl听写与B1–B8、Codex原聊天/微信/默认Beam/受限浏览器语音、视觉桌面矩阵/付款手机实收、macOS正式安装回滚和Windows构建封装真机仍缺验收。T1未整体验收，完整新版未交付、未安装，release关闭。

新增AAD/文档135/135、1655.951875ms（/tmp/moss-r68-docs.log）。Rust实际子进程68/68、5.55s、exit0（native.log/exit）；Tauri debug重嵌入构建1m12s成功、exit0（build.log/exit）；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS、exit0（webview.log/exit）。动作后无probe/cargo/rustc残留，无安装、物理输入或真实业务验收。未修改原生源码，非安装Swift构建复用此前证据，不冒充本轮执行。完整回归另记。

完整默认并发npm test未通过：1332总计、1331通过、0fail、1cancelled、95618.199083ms、exit1（/tmp/moss-r68-full.log/exit）。最大行原15秒期限超时15135.376709ms；populate33/authenticate5207ms、worker receipt8705/exit8723ms、over-limit14039/corrupt-over-limit14811ms，无complete标记。全部250000加密调用已观察，实际worker退出不等于整项通过。AAD构造优化未解决整项超时；不能按两次不同调度负载的时间差宣称全流程提速或根因关闭。失败保留，不移动准备阶段出15秒计时、不提高期限、不串行化、不重跑刷PASS；下一步须同时诊断fixture准备/调度与后续拒绝阶段，仍需完整稳定性证据。本批仅局部语义与原生链路验证，未整体验收。
