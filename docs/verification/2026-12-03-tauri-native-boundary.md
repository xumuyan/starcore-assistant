# SC-20261203-020 原生超时请求边界

起点b2a373f6e9bd1b2a4e04fccb0a1f6d4e906c01a0，跟踪干净、仅原.local/。已读取第19轮独立WebView第二轮TIMEOUT记录。先只读查询远端仍e5f1fde，再普通补推b2a373f并独立查询精确一致；不是重复已成功推送。

新增仅显式debug macOS自检启用的原生16条环形边界记录：open/各Request闭合kind、enter/worker/returned/failed，以及active/queue非空/event存在/completion四个Boolean位。没有request编号、session、路径、key、model、event内容、原错误；不增加IPC。authorize后才记录、正常应用不记录、成功自检不输出。失败或原20秒watchdog用独立trace.try_lock输出，不等待业务Bridge，不延长超时。runner白名单增加固定标记，失败输出上限从12到32以容纳16条边界和8条生命周期；64KiB/30秒、严格PASS序列不变。

当前构建59.41s后只运行一次实际WebView，首轮start/service/ping后原生TIMEOUT，status1/signal/error=null/timeout=true。最后边界：text returned 0001、poll enter/worker/returned 1110，没有后续ACK进入原生。1110从高位到低位表示completion、event、queue非空、active，所以本次Poll已完成并携带待ACK事件、无活动请求。之前cancel returned 1000及新text进入也可见。范围缩小到原生返回之后、renderer接收/DOM提交/ACK发出之间；不证明页面已收到/画出，不证明disable历史失败同根因。未重试。

证据/tmp/moss-r20-webview.log；Rust53/53、5.45s（rust.log），专项15/15（related.log），Tauri59.41s（build.log），Mac非安装构建RUST_HOST_READY/APP_BUILT（mac.log）。完整回归见日志。源码检查和两个Rust单元验证环形上限/闭合词汇/不含payload，真实WKWebView失败诊断实际生效。实际业务自检仍失败，不是阶段验收通过。

后续需验证隐藏WKWebView调度与返回到DOM ACK链路；Tauri文档列出macOS14+ background_throttling策略，但本批未修改策略或据此宣称根因。成功WAL恢复按钮、崩溃残留保留清理/旧配置加密历史迁移回滚生产单消费者/异常I/O全负载、真实聊天唤醒连续语音ASR播报退出恢复监听/右Ctrl录音插入复制Esc权限焦点互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考动效托盘穿透焦点多屏DPI睡眠性能生命周期、付款真实页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均待完成。完整目标不缩减，T1未整体验收、完整新版未交付、未安装；不恢复已移除面板，不改真实数据配置权限或.local/。
