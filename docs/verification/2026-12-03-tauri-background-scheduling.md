# SC-20261203-021 隐藏请求所有者的调度策略

前一批7a4d64aee16cab9b0c0bd669d06896453652e6c0已普通推送并精确核对。前一构建唯一实际WebView失败，原生最后poll returned 1110却没有后续ACK；保留/tmp/moss-r20-webview.log，不重试旧实现。

检查当前锁定Tauri2.12.5文档与wry实现：隐藏WKWebView默认可能暂停任务，background_throttling在macOS14+受支持；当前系统27.2.1。设置页持有用户显式启动的请求控制器，需在隐藏时处理IPC回复、提交DOM后ACK，因此仅settings使用BackgroundThrottlingPolicy::Disabled。chooser/history/overlay/未知label继续Suspend。与debug自检无关，普通隔离壳一致；不show、不focus、不改原生20s/WebView30s/DOM4s/IPC3s/stop500ms、不提前ACK、不放宽身份/队列/完成判定、不自动启动服务或联网、不安装、不改生产数据权限配置。空闲设置页的持续后台调度可能增加功耗，需真机性能评估；其他页面不放开节流。macOS14以前和非macOS受支持性不承诺，Windows隔离/后台策略另验收。

验证：
- 新JS测试先在旧源码确定性失败（bg-before.log），随后通过；这是配置接线对照而非完整复现历史WebKit停滞。
- 首次Rust编译因错误引用私有tauri::webview::BackgroundThrottlingPolicy失败；改用公开tauri::utils::config导出，无新依赖。检查器保留bg-rust.log，诊断cargo --no-run未运行业务。
- 当前Rust/真实IPC54/54、4.72s（/tmp/moss-r20-bg-rust2.log），包括仅settings取消后台暂停的原生测试；Tauri46.43s（bg-build.log）。
- 当前构建唯一一次实际隐藏WebView完成两轮start/service/ping/stop并PASS（bg-webview.log），没有重跑同一实现谋取通过。不证明所有历史disable/恢复/full13条失败同根因，不代表长期稳定或物理输入/画面阅读验收。
- Mac非安装构建RUST_HOST_READY/APP_BUILT（bg-mac.log）；完整npm test1132/1132、61755.731625ms（bg-full.log）。专项及文档最终结果见操作日志。

结论：当前隐藏请求链路实现自检通过，长期稳定/功耗/多系统仍待验收。T1未整体验收、完整新版未交付、未安装。成功WAL恢复按钮路径、崩溃残留保留清理、旧设置加密历史迁移回滚与生产单消费者、异常I/O全负载、真实聊天语音唤醒ASR播报退出恢复监听、右Ctrl听写插入复制Esc权限焦点互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考动效托盘穿透多屏DPI睡眠性能、付款真实页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机均保留。不恢复被删除面板；不修改安装产品、真实数据或原.local/。
