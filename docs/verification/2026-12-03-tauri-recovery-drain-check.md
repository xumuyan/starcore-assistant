# SC-20261203-018 恢复测试观察真实终态

第18轮独立记录的WAL测试失败已核对/tmp/moss-r18-audit-full-toolchain.log：desktop-service-protocol.test.mjs:170，recovered为undefined。该失败不能归因于Rust工具链，后续全绿不撤销它。

原测试用64次快速poll等恢复线程，而无完成断言即检查recovered。确定性对照模拟第81次才交付storage且总时间81ms：旧64次循环得到undefined；新helper持续观察本请求的真实终态通过。说明旧测试存在确定性轮询次数缺陷，不证明历史那次恢复一定成功，也不证明所有WAL间歇问题已解决。

新增仅测试用drainRequest，捕获已接受session/request，既有3秒作为整个drain期限（不延长每回复3秒、进程5秒watchdog或生产10秒worker期限），逐次poll/原event精确ACK，要求同session/request、ready、active空/queue0/completed才返回。事件数量32上限，拒绝foreign/失败/未接受/超时；不重新提交restore/recover，不重试失败，不截断原断言。两个crash模式及restore均要求恰好一个storage事件，原新编号/历史/源逐字节不变/EOF正常退出断言保留。

四个专门用例覆盖64次假阴性、3秒总期限、身份/失败、ACK后仍活动不提前完成。与真实打包子进程专项18/18（/tmp/moss-r19-drain.log），最终完整回归见operatelog。仅测试和文档改动，无生产源码/制品变化，不重复构建或WebView来覆盖前次失败。

当前实际WebView仍以上轮第二轮disable deadline为失败证据；此批未解决或重新验收它，接下来定位关闭联网步骤及补成功WAL恢复按钮路径。T1未整体验收、完整新版未交付、未安装。完整目标不缩减：保留清理崩溃恢复/旧配置加密历史迁移回滚/生产单消费者/异常I/O全负载，真实服务商聊天/唤醒连续语音ASR播报/退出恢复监听/右Ctrl听写插入复制Esc权限焦点互斥，项目Codex原聊天交接微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音，参考动效托盘穿透焦点多屏DPI睡眠性能生命周期，付款真实页面触发手机实收焦点保持，可信运行时macOS正式分发授权安装回滚和Windows构建打包真机均待完成；不恢复已移除面板，不改真实配置数据权限或原.local/。
