# SC-20261203-023 成功WAL恢复按钮路径

起点0ef73fdc0c73cfe72e4aeab321160385e078db24已普通推送并独立精确核对。完整范围不缩减。

仅非exit的显式debug macOS self-check创建固定service-Wal123合成崩溃源，位于native独占创建的临时base及其sandbox。使用现有明确MOSS_T1_NODE、固定内嵌eval、现有posix_spawn/CLOEXEC白名单/空环境/根lease，无renderer路径或新权限；启动前创建，真实SIGKILL且waitpid回收后释放lease，3秒预算不重试。目录0700/文件0600，随机合成密钥，精确正常schema/AAD/JRV1 AES-GCM；WAL提交一条synthetic committed WAL history，随后BEGIN IMMEDIATE插入未提交大块尾部并SIGKILL。没有真实聊天或生产密钥。缓存只持有最多4个各≤2MiB源文件字节用于结束比对，不输出文件/密钥内容。原生fixture测试验证创建独占、真实崩溃及源改变检测。

当前页面自检在原有文本/取消/重发完成后输入固定候选编号，点击实际data-storage-recover按钮；checkRecoveryCommit要求新一致request/同请求completed/active空/queue0/transportPending=false、按钮可用、新storageRevision、新且不同源ID。随后通过原有历史按钮与布局ACK读取，要求唯一已提交合成记录及联网关闭。第二轮再次从同一崩溃源恢复，不能恢复未提交无效尾部。正常bridge停止回收后重新取得lease，逐文件字节比对原DB/WAL/SHM/key不变，输出固定T1_RECOVERY_SOURCE_UNCHANGED；缺此标记runner拒绝PASS。成功后按原规则清理任务临时base。fixture创建失败可能保留本任务临时目录，不自动扫描/清理其他残留。普通启动/exit-check/cargo业务测试不自动创建fixture；没有安装或生产数据更改。

实际验证：
- Rust56/56、5.10s（/tmp/moss-r21-wal-rust.log）；初始Tauri53.33s（wal-build.log）。
- 初始实现唯一WebView FAIL，cancel-text unavailable，status1/signal/error=null/timeout=false（wal-webview.log）。恢复成功后清空输入是原产品行为，测试把恢复插在取消前使后续文本控件不可用；未修改产品或放宽断言，改为完成文本/取消/重发后再测恢复。
- JS权限源码测试正则括号未转义失败（wal-related.log），修正测试表达式，不放宽运行时权限；当前18/18（wal-related2.log）。
- 修改接线后Tauri5.17s（wal-build2.log），唯一一次当前构建隐藏WKWebView两轮start/service/ping/stop及T1_RECOVERY_SOURCE_UNCHANGED、PASS（wal-webview2.log）。不是对同一实现重复运行求通过。诊断IPC可能扰动时序，不能否定第20轮独立停滞或证明其修复。
- Mac非安装RUST_HOST_READY/APP_BUILT（wal-mac.log），完整npm test1139/1139、62566.608709ms（wal-full.log）。最终相关/文档见操作日志。新增JS3项新request/新发布/完整drain、失败外来身份不重提、固定fixture与shutdown比对接线；runner测试拒绝缺源不变标记。

结论：当前成功WAL恢复按钮的程序驱动DOM→Rust→Node→worker→DOM历史→原event ACK→stop/reap→源不变检查通过。不是物理输入、显示阅读、DELETE热journal按钮、完整崩溃/I/O/取消/性能矩阵、长时稳定或一般损坏数据库修复验收。第20轮history停滞仍未解释。

仍待：崩溃残留保留清理、旧设置加密历史迁移回滚生产单消费者、异常I/O全负载；真实聊天唤醒连续语音ASR播报退出恢复监听；右Ctrl听写插入复制Esc焦点权限资源互斥；项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音；参考动效托盘穿透多屏DPI睡眠生命周期性能功耗、付款真实页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机。T1未整体验收、完整新版未交付、未安装；不恢复已删除面板、不改真实配置数据权限或原.local/。
