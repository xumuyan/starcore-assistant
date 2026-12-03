# SC-20261203-029 页面诊断单在途边界（未验收检查点）

## 核对

第27轮起点a21e7009c5a5bef535f638379d05890295a11650，本地与只读远端精确一致，跟踪文件干净，仅原.local/。读取规则、PLAN、日志、028证据及第26轮独立成功完整回归日志1153/1153；独立先前PATH/HOME启动失败及默认stable缺manifest的52项失败保留，不算产品故障已解决。环境仅在检查进程设置既有Node24.15.0/Rust1.100.0，未修改全局工具链。

## 实现与边界

旧createRendererTrace有512次发送上限，但每条事实立即invoke，不限制同时未返回的诊断请求。它可能给原生主线程/custom protocol和JS回调增加负担；这只是风险和可收敛的资源边界，不是历史停滞已确定根因。

现在仅显式self-check启用时：
- 最多一条诊断IPC在途，额外事实保留最近16条，超出丢弃队首；全部有效输入仍最多接受512次（包括随后被丢弃的事实）。无效词汇不占预算。
- 诊断成功返回后才发送下一条；拒绝或同步抛错后停止本trace并清空待发队列，不重试。停滞时最多保留一条在途和16条待发，不使用看门狗重发或恢复业务。
- 队列仅保存固定stage/kind，不保存reply/聊天/凭据/错误/路径。原生settings权限、显式native-owned check、512上限、16条环形、closed枚举不变。
- 不await诊断、不提前ACK，不改变业务单在途、cancel优先、原事件身份、DOM layout提交、业务调度、任何期限/验证条件。普通产品页面诊断仍关闭。
- 诊断队列可能丢弃旧事实，停滞/退出时最近事实可能还未交付；失败输出中的“未记录”不证明页面没执行。没有精确跨请求关联，诊断仍有开销，也不保证与业务IPC完全无资源竞争。

## 测试

模拟覆盖停滞512输入仅一条调用、队列最后16保留且顺序正确、总预算、无效词汇、同步抛错/拒绝停止不重试、正常序列始终最多一在途。实际createRequestController配永不返回的诊断Promise，history→原事件layout commit→ACK→Poll→排空/transportPending=false仍完成；原ACK对象身份断言保留。模拟结果不是WKWebView交付验收。

- /tmp/moss-r27-related.log：30/30，290.521916ms。
- /tmp/moss-r27-build.log：Tauri变化构建非安装通过，1m04s。
- /tmp/moss-r27-rust.log：Rust/真实子进程IPC58/58，5.45s。
- /tmp/moss-r27-webview.log：变化构建唯一一次检查FAIL，status1/signal=null/error=null/timeout=true（原生TIMEOUT标记，不是外层spawn超时）。第一轮start/service/ping后停滞；最后text返回0001、Poll经paced/locked/written/received/validated返回1110，未记录随后ACK。renderer尾为received/publishing/published none，之前有storage layout/commit；有限且有延迟的独立环形不能精确关联末尾请求。不含恢复源不变结束标记，未完成两轮恢复/停止。没有重复同构建求PASS。

## 未验收及完整范围

本批收敛诊断在途资源，不是WebView停滞修复。变化构建仍失败，不能交付为已验收修复；上轮resend deadline/ACK returned1010及历史authority/返回无ACK/disable/恢复/13失败均保留。最大行10秒监督失败、15秒外层取消及worker wall/CPU差异仍待定位，不放宽期限或串行化默认并发。

接着定位native→JS交付及全负载等待，并推进异常I/O/取消/崩溃残留治理/长期后台功耗、旧配置加密历史迁移回滚和生产单消费者。完整真实聊天服务商、唤醒连续对话ASR播报退出恢复监听、右Ctrl实录插入复制Esc焦点权限互斥、历史设置/项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭受限HTTP/HTTPS浏览器语音、付款真实触发手机实收焦点保持、参考动效托盘穿透多DPI/Spaces睡眠性能、可信运行时macOS正式分发授权安装回滚及Windows构建打包真机全部保留。T1未整体验收、完整新版未交付、未安装。没有恢复已移除面板，未改真实数据/配置/权限或.local/。

## 最终回归

/tmp/moss-r27-docs.log专项与文档96/96、403.445958ms；/tmp/moss-r27-full.log完整1156/1156、68913.9185ms，0失败/取消/跳过。最大行累计authenticate2811/over-limit10560/corrupt-over-limit10819/complete11211ms，worker online204/receipt7692/exit7729ms，退出在8秒采样之前，不能填入本次CPU值。没有修改恢复worker，不归因本批诊断或认定历史10秒超时修复。git diff --check通过。本批无原生源码改动，未重复Swift/macOS非安装构建；Tauri构建、Rust真实IPC通过不能替代失败的实际WebView。完整回归通过仍不构成完整产品交付。
