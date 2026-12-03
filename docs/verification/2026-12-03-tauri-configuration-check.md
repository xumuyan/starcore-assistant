# SC-20261203-019 配置请求身份与有界超时诊断

上轮独立WebView第二轮disable deadline已读取核实；本批不声称根因已定位或修复。旧配置自检仅看联网标签与按钮；新增checkConfiguration要求新request身份、同请求completed、active空、queue0、transportPending=false、按钮可用及期望联网标签。旧标签和旧completion不能充当新配置成功回执，失败/身份变化立即拒绝。不重试点击、不延长4秒DOM/20秒native/30秒runner期限。

仅正常收到4秒DOM超时后将当前受控状态归为deadline-unaccepted/transport/operation/events/network/controls六类，WeakMap固定词汇与Rust闭合serde枚举拒绝额外字段，runner白名单。没有原错误、DOM数据、密钥、内容或路径输出；不增加IPC权限，沿用显式debug自检settings窗口的失败出口。完全停滞或原生20秒先到则无法获得这些细分信息。

专项34/34通过，四项新测试覆盖陈旧标签、新身份、实际排空、六类固定诊断、失败/外来身份/不可用按钮。Tauri当前构建1m31s成功（/tmp/moss-r19-config-build.log）。仅一次实际WebView：首轮start/service/ping后TIMEOUT，status=1、signal/error=null、timeout=true，未返回配置细分类（/tmp/moss-r19-config-webview.log）。失败保留，不重复运行，不以单元测试当作实际验收。成功ps快照未见本任务探针残留。

Rust与真实IPC51/51、5.04s；原生源码改动已做Mac非安装构建RUST_HOST_READY/APP_BUILT。完整回归与最终文档检查见operatelog。没有安装/替换产品、调用付费服务或修改用户权限数据配置。

T1未整体验收、完整新版未交付、未安装。下一步应继续确定当前native超时与disable问题发生在哪个等待边界，成功WAL恢复按钮实际路径仍未完成。完整范围保留：崩溃残留保留清理/旧配置加密历史迁移回滚/生产单消费者/全负载异常I/O；真实聊天唤醒连续语音ASR播报退出恢复监听/右Ctrl录音插入复制Esc权限焦点互斥；项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音；参考动效托盘穿透焦点多屏DPI睡眠性能生命周期；付款真实页面手机实收焦点保持；可信运行时macOS正式分发授权安装回滚Windows构建打包真机。不恢复已移除面板，不改原.local/。本批只是失败检查加强，不是完整交付或稳定性验收成功。

补充全回归证据：首轮config-full.log在外层150秒中断前已有13条失败标记，涉及控制启动、恢复取消、打包DELETE/WAL恢复、协议和fork等；不将其全部归为外层中断。确认无测试残留后保持内部期限/并发不变，以300秒外层补验1129/1129通过；该通过不解释首轮失败根因，失败和中断均保留。
