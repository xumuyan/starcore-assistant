# SC-20261203-025 等待链路分段与当前恢复按钮证据

## 核对

第23轮读取规则、计划、日志及第22轮独立回归日志。起点本地d01f05c722230324445c164e5271adede25511a5、跟踪文件干净/原.local/；本轮只读远端查询精确相同，未重推旧提交。成功ps未见任务探针/编译/Git通信残留。只有根AGENTS.md，无嵌套规则。

第22轮独立完整回归1141项中1140通过、1项取消，50000条实际worker测试15007.573708ms、报test timed out after 15000ms。这与上轮实施1141/1141是不同运行，不能覆盖。既有WebView第二轮authority deadline、最后poll worker而无returned和最终源不变，也保留失败。没有重跑该旧构建。

## 变更边界

- 原生仅显式自检的固定16项环形增加paced/locked/written/received/validated/retiring/retired。依次表示原50ms pacing之后、Bridge锁实际取得、writeln成功、原3秒recv成功、身份及载荷校验通过、错误路径Session Drop前后。retired在真实stop/reap/reader join之后；written不证明Node已读取，received不证明页面收到。
- Check.base/settings授权、失败dump的非阻塞try_lock（record仍是原Mutex lock）、失败才输出、四Boolean且不含ID/路径/内容的边界不变。普通启动不存记录。runner只新增闭合枚举白名单，48标记/64KiB/30秒上限不变；16环在更多阶段下覆盖的请求历史更短，不能跨请求精确关联。
- 不新增IPC、不改协议/业务ACK/恢复/超时/后台策略。诊断调用仍可能扰动调度，因此通过不能作为性能修复证据。
- Rust真实IPC测试覆盖正常locked→written→received→validated、陈旧身份只到locked且不退休；仅SIGKILL本测试自有child后，错误路径retiring→retired、Bridge为空、独立进程能取锁。JS验证新增白名单且拒绝未知枚举/原文、记录点位于真实操作之后。
- 50000行现有测试仅增加六个固定阶段与自测试开始的累计毫秒diagnostic：setup/populate/authenticate/over-limit/corrupt-over-limit/complete。没有输出数据或路径，保留15000ms测试期限、10000ms验证预算、50000/50001数量、所有源字节比较、主线程响应断言与默认并发；没有拆分测试或重试。阶段输出不是历史根因证据，若线程长时间同步阻塞仍可能无法及时输出。

## 实际结果

- `/tmp/moss-r23-related.log`：24/24；其中最大行测试累计populate21ms、authenticate500ms、over-limit1304ms、corrupt-over-limit1355ms、complete1396ms。
- `/tmp/moss-r23-rust.log`：58/58、4.87s，真实子进程IPC。
- `/tmp/moss-r23-build.log`：Tauri非安装构建47.79s。
- `/tmp/moss-r23-webview.log`：改变诊断后的构建唯一一次实际WKWebView运行，两轮start/service/ping/stop，之后T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS。
- 此PASS要求两轮各自实际DOM按钮WAL及热journal恢复→新副本ID/新请求→唯一合成已提交历史→原事件ACK/排空→stop/reap→原七源文件逐字节不变→清理专属临时根。现在取得热journal成功按钮的程序驱动端到端证据；不是物理输入、任意DB恢复、生产数据迁移或完整I/O崩溃矩阵。
- `/tmp/moss-r23-full.log`：完整1141/1141，62563.390125ms；阶段累计populate37ms、authenticate2627ms、over-limit8855ms、corrupt-over-limit9069ms、complete9245ms。准备阶段约2627ms，实际认证段约6228ms；该运行比专项慢，不能仅凭这组数据认定历史15秒超时根因，更不能说已修复。
- `/tmp/moss-r23-diagnostic.log`：新增白名单/位置断言5/5。
- `/tmp/moss-r23-mac.log`：非安装RUST_HOST_READY/APP_BUILT。无安装、授权修改或生产产品重启。
- 最终文档及完整回归见操作日志，本批不重跑当前PASS的WebView。

## 未解决与下一步

本批是定位能力及成功恢复路径证据，不是停滞修复。未捕获当前失败的细分边界。历史authority deadline、poll返回1110但无ACK、disable deadline、真实恢复失败以及完整回归15秒超时/13失败均继续保留。下一次自然失败需结合阶段定位pacing、争锁、写入、Node响应或退休；不提高原期限、不串行化全回归、不重试至通过。

继续长期隐藏调度/功耗稳定、worker系统I/O退出延迟、残留保留清理、全负载异常I/O取消、旧配置加密历史迁移回滚/生产单消费者，以及真实服务商聊天、唤醒连续语音ASR播报退出恢复监听、右Ctrl录音插入复制回退Esc焦点权限互斥、项目Codex原聊天交接微信默认Beam完成弹框默认关闭HTTP/HTTPS浏览器语音、付款真实触发手机实收焦点保持、参考动效托盘多屏DPI穿透睡眠性能、可信运行时macOS正式分发授权安装回滚及Windows构建打包真机。已移除面板不恢复。T1未整体验收、完整新版未交付、未安装，真实数据配置权限和.local/未动。

最终记录：增加文档守卫后专项首跑79/110、31个旧“当前下一步024”文档断言失败（final-related.log）；按当前025检查点更新全部旧断言，保留历史024失败证据，不删断言。修正后final-related2.log为110/110、2757.940292ms；final-full.log完整1142/1142、64463.795375ms。最大行阶段累计0/49/3370/11033/11304/11563ms，仍在原15000ms内，但更接近边界，不认定负载问题解决。
