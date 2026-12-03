# SC-20261203-027 清理错误不覆盖恢复发布结果

## 核对与范围

第25轮起点50ce9eb91a118ce83367b3c856c72a073278fea7，本地/只读远端精确相同；跟踪文件干净，只有原.local/。读取根规则、计划、操作日志、第24轮独立完整1145/1145及已有WebView两轮PASS/源不变证据，未重跑旧构建或重推旧提交。成功ps未见任务探针/编译/Git残留。

## 缺陷与修正

recoverSession原finally直接rmSync：rename已经发布后清理stage失败，会使原return的新编号被清理异常覆盖；发布前也会覆盖真实验证失败或取消原因。已发布副本并不会随异常回滚，但调用方得不到ID，形成错误结果。

本批只改变清理异常处理：
- superviseRestore实际worker exit后才进入finally；预取消仍不创建stage。
- 对本次stage及（如存在）未发布空destination分别尝试一次删除，各自捕获失败，后一项不受前一项失败阻断。
- 成功rename后destination变量立即清空，已发布副本永不进入清理集合。
- 清理失败不覆盖已发布ID，也不覆盖验证/取消错误；不重试、不扫描、不删除source或历史残留。
- remove注入仅模块测试可用，默认固定rmSync；请求协议不增加清理指令或函数参数，外部不能选择文件系统实现。
- 清理失败仍可能留下自己的临时目录，本批没有残留清单/UI告警/自动保留清理机制，也不声称finally必然清空目录。进程崩溃/rename持久化/fsync、系统I/O延迟、同账户恶意竞态未解决。

## 验证

新增两个真实SIGKILL热journal源+实际worker测试，在清理边界注入EACCES/固定错误（不是实际磁盘权限或硬件故障）：
1. 发布后清理失败仍返回有效新ID，只有stage进入一次清理，stage下原ID目录已空，重新验证/打开副本可读唯一合成已提交历史，源DB/journal/key逐字节不变，恰好两个service目录。
2. 错key验证失败以及活动取消，均保持原错误或取消对象，只有一次stage清理，无副本发布，源不变，明确保留一个stage。

原无异常清理、取消排空、WAL/热journal源不变及请求身份断言保留。

编辑脚本在实现写入后给const路径变量赋值TypeError，已检查部分副作用：只有实现写入，测试尚未新增。首轮related.log的19/19不包含新测试；只补未执行的测试写入后related2.log为21/21、4253.324541ms。未把首轮当成新增测试通过。

- `/tmp/moss-r25-rust.log`：58/58，5.68s，当前嵌入sidecar真实IPC。
- `/tmp/moss-r25-build.log`：Tauri非安装52.36s。
- `/tmp/moss-r25-mac.log`：非安装RUST_HOST_READY/APP_BUILT。
- `/tmp/moss-r25-webview.log`：改变构建唯一一次FAIL，status=1/signal=null/error=null/timeout=false。第一轮start/service/ping后`T1_REQUEST_FAILURE resend deadline`；未到恢复按钮及stop，无结束源不变标记，不能沿用上轮PASS作为本轮通过。

最后原生边界：poll entered→worker→paced→locked→written→received→validated→returned 1110；随后ack entered→worker→paced→locked→written→received→validated→returned 1010。1010是完成/队列非空/无事件/无活动。页面尾部为message received/publishing/layout/commit/published，未记录最后ACK之后的received或下一poll。无精确跨请求ID关联，有限环形/诊断可能扰动时序；原生returned不等于JS收到。不推断根因是渲染暂停、ACK逻辑或本批恢复清理；没有重复当前构建至PASS、增加超时或提前ACK。

## 未验收

当前WebView不通过，历史authority deadline/返回后无ACK/disable/真实恢复失败/13失败/15秒最大行取消仍保留。清理异常的局部测试不是完整崩溃残留治理或硬件异常I/O验收。后续先定位自然失败的返回交付/事件推进，并补残留保留清理、异常负载取消、长期后台功耗、旧配置加密历史迁移回滚及生产单消费者。

完整真实聊天服务商、唤醒连续语音ASR播报退出恢复监听、右Ctrl实际录音插入复制Esc焦点权限互斥、项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音、付款真实触发手机实收焦点保持、参考动效托盘穿透多屏DPI/Spaces/睡眠性能、可信运行时macOS正式分发授权安装回滚、Windows构建打包真机全部保留。T1未整体验收、完整新版未交付、未安装，不恢复已移除面板，不动真实数据配置权限/.local/。

## 最终回归失败记录

/tmp/moss-r25-final-related.log专项109/109、5945.805875ms。/tmp/moss-r25-full.log完整1148项：1147通过、1失败、0取消/跳过，82764.620959ms。失败为实际50000条worker认证，在14820.024667ms报restore validation deadline exceeded，栈位于restore-worker.mjs主线程10秒timer；阶段累计setup1/populate95/authenticate4732ms，未到over-limit。不同于历史15秒外层取消：这次原10秒supervisor预算已到期。superviseRestore仍在真实exit后才reject；不说明系统I/O、worker启动/调度、认证各耗时占比，不能归因本次清理处理或认定上轮扫描优化失效。未重复完整回归求PASS，未改期限/并发。

因此本批是未验收的实现检查点：清理异常专项通过，但完整回归和当前WebView均未通过，不能交付为已完成修复。后续需在不放松断言和预算的前提下定位最大行负载与ACK返回交付。
