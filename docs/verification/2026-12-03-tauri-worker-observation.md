# SC-20261203-028 最大行 worker 生命周期与资源观测

## 起点和范围

第26轮已读根规则/PLAN/operatelog/027证据，工作区跟踪文件干净，原.local/未动。本地与只读远端精确为85ed24412117ee51531d776d546154a016601517。读取第25轮执行日志1147/1148的10秒supervisor失败、独立日志1148/1148及唯一WebView resend deadline失败；不撤销任一历史失败。

本批仅修改测试与文档，不修改产品、worker协议、构建或安装。新test-helpers/restore-worker-observation.mjs包装原launchRestoreWorker返回的真实worker；最大行测试仍用原superviseRestore及同一默认worker工厂。原10秒监督、15秒测试、默认并发、50000/50001行认证、响应性、源字节不变断言均不变。不开启provider、不读生产密钥或聊天，不调整权限。

## 观测边界

- 只记录固定launched/online/receipt/error/exit及相对毫秒，不序列化回执、错误、路径、线程ID或workerData。online是宿主观察到启动事件，不是模块导入/DB打开/认证开始的精确边界；receipt是消息事件，不代表验证成功或退出。
- 仅一次8000ms采样：worker.performance.eventLoopUtilization及worker.cpuUsage（微秒换算毫秒）。不增加业务消息、不循环采样、不改变终止、timer或真实exit所有权。
- exit清除尚未触发的采样timer及监听器；已发出的CPU查询无法取消，迟到结果丢弃、不等待。异常/不支持采样只记录固定unavailable，report异常吞掉，不能替换被观察结果。
- event-loop active包含同步阻塞/调度等，**不是CPU时间**；CPU也不是密码认证专属耗时。当前测量没有逐行、DB I/O或GC细分，不能用差值单独归因某个系统部件。采样本身可能扰动时序，非零开销。
- 模拟测试覆盖固定词汇/隐私、晚到CPU、exit清理、API/report异常，以及最大行测试保留原工厂/监督/预算/断言。

## 实际结果

- /tmp/moss-r26-related.log：22/22，3162.228167ms；低负载最大行2676.242042ms，准备995ms，worker online45ms/receipt1519ms/exit1523ms；8秒采样未触发。
- /tmp/moss-r26-full.log：完整1152/1152，71136.306083ms，0失败/取消/跳过。最大行累计setup4/populate63/authenticate4527/over-limit13308/corrupt-over-limit13527/complete13793ms；worker相对launched0/online191/sample8002/loop8003/CPU8003/receipt8732/exit8759ms。样本active7922ms、idle0ms，CPU user718ms/system40ms。当前wall time大于线程CPU累计，不能只归因CPU计算；不证明旧超时根因、系统I/O或调度占比，更不证明性能修复。仍接近15秒外层期限。
- 产品代码及构建输入未变，因此未重复Rust/Tauri/macOS构建或同构建WebView。最近产品WebView仍为第25轮resend deadline FAIL、ACK returned1010后未记录JS接收/下一Poll、无最终源不变标记。原生返回不等于JS交付，本批无新WebView验收。

## 当前未验收

这只是测试观测能力，不是最大行超时或WebView停滞修复。历史10秒监督失败、15秒测试取消、authority/返回无ACK/disable/恢复失败及13失败保留。下一步利用wall/CPU差异继续定位调度与同步I/O，并定位native返回至JS接收，禁止扩大期限、降低认证/ACK要求、串行化默认并发或重复同构建求PASS。

T1未整体验收、完整新版未交付、未安装。完整范围仍包括崩溃残留治理/异常I/O取消/后台功耗、旧配置加密历史迁移回滚及生产单消费者，真实聊天服务商/唤醒连续语音/ASR/播报/退出恢复监听，右Ctrl实录插入复制Esc焦点权限互斥，项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭受限HTTP/HTTPS浏览器语音，付款真实页面触发手机实收焦点保持，参考动效托盘穿透多屏DPI/Spaces睡眠性能，可信运行时/macOS正式分发授权安装回滚及Windows构建打包真机。不恢复已移除面板，不动原.local/或真实产品数据配置权限。

## 文档及最终回归

新增文档守卫后/tmp/moss-r26-docs.log为93/93；/tmp/moss-r26-final-full.log完整1153/1153、69229.6075ms，0失败/取消/跳过。最大行累计authenticate4715/over-limit12649/corrupt-over-limit12788/complete13056ms；worker online248/receipt7884/exit7907ms，退出先于8秒采样，故无该次CPU/ELU样本，不以缺样猜测耗时。该次是包含新文档测试的最终回归，不是重跑失败或重跑WebView求PASS。此前CPU样本与所有历史失败均保留。
