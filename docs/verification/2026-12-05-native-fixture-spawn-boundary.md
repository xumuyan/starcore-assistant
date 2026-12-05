# SC-20261205-050 原生签名测试的描述符边界

第14轮独立验收有效环境native89/90，isolation::tests::real_lock_contends_and_releases_without_deleting_inode在drop后重获失败，证据/tmp/moss-r14-audit.rbbPGV/native-confirm.log；初漏MOSS_T1_NODE的66/90另存，不冒充有效结果。源码检查runtime_seal测试Fixture::sign用Command.output，没有经过同进程已有spawn_boundary；其他正常测试spawn已覆盖，故签名的transient descriptor snapshot是可疑遗漏，但未抓到上轮实际持有锁的PID/描述符，不能断言已经证明唯一根因。

仅修改签名测试spawn：shared spawn_boundary作用域内.spawn，作用域外wait_with_output。仍允许多个spawn重叠；Lease acquire/drop写边界不会落在该spawn窗口。没有生产锁逻辑变更，不加LOCK_UN、不删inode、不延长截止、不加重试/全局test-threads串行，不改原重获断言；不能修复边界之外的外来fork。源码测试确保这个新子进程点遵守spawn/作用域外wait契约。第一次修正后native90/90、4.91s/0（实际临时helper /tmp/moss-r14-audit.rbbPGV/helper，显式Node/Rust环境），相关10/10、507.405416ms/0。成功重跑不单独证明历史根因闭环，保留未定位实际持有者的限制。

第049远端先查为5fba045；本轮普通push成功后精确远端fe66341ccb129ec025cbf40b382c45120939c5d3。未重复任何已成功推送。当前050完整回归/构建另记。未读取.local/私人配置模型、不安装替换现用MuYan.app、不录音播放/启用热键/请求权限、微信停用保持。

范围不变：两项语音功能仍未交付，T1未整体验收。页面voice_send/next业务接线、完整PCM到Node/settlement、真实ASR工厂及显式有效模型、“沐言”识别回答播放字幕继续停止、独立右Ctrl/Esc跨应用安全插入和完整复制回退、正常权限设备验收与原功能现场回归均未完成。此原生回归修正不替代继续实现功能，也不替代真实设备验收。

本批结果：相关/文档234/234、3807.340959ms/0；完整2133/2133、207207.691125ms/0，无fail/cancel/skip（启动时新增文档断言尚未追加，另行相关覆盖）；mac --ui-only --no-install/0、RUST_HOST_READY/APP_BUILT。git diff --check通过。未执行新Debug/WebView/真机验收，不拿历史替代；原生90/90为本轮显式实际helper结果。
