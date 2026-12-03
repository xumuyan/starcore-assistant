# SC-20261203-024 热journal恢复按钮检查（未验收）

## 起点与范围

第22轮先核对本地/远端均为42af2728723ce8703b6574eee19beb90974d7171、跟踪文件干净且仅原.local/，读取计划/日志及第21轮独立WebView两轮PASS。未重推、未重复安装。上轮WAL成功DOM证据仍有效，但不代表整体稳定。完整目标不缩减。

## 修改

- 在现有native-owned显式debug macOS自检夹具中增加固定service-Jrn123；只由编译期WAL脚本替换固定ID、DELETE/FULL PRAGMA及合成历史构造，不接收renderer路径/脚本或新环境输入。
- 与WAL夹具同一原生root lease、同一既有3秒总预算，两个固定子进程各自SIGKILL并waitpid回收；BEGIN IMMEDIATE小缓存大块未提交写入产生热journal。快照要求精确三文件、journal>512字节及SQLite热日志魔数、0600单链接同uid普通文件、单文件≤2MiB；两夹具总共七文件上限14MiB。原有关闭后源字节不变检查现在覆盖两个源。
- 实际页面在原文本/取消/重发及WAL恢复之后再按相同新请求/终态/完整排空规则点击journal恢复，并要求唯一合成已提交历史及联网关闭。加强恢复断言：副本编号也必须不同于点击前当前编号，不能仅不同于源编号。
- 新增Rust真实热journal/篡改检测测试、JS双模式接线测试；既有JS测试增加旧当前ID即使新revision也不能冒充新副本的断言。未改产品恢复实现、IPC权限、ACK、自动联网或超时。

## 实际验证

- `/tmp/moss-r22-related.log`：4/4。
- `/tmp/moss-r22-rust.log`：57/57、4.83s，包含真实SIGKILL、热journal魔数与源变化检测。
- `/tmp/moss-r22-build.log`：Tauri非安装构建48.50s。
- `/tmp/moss-r22-webview.log`：当前构建只运行一次，**FAIL**。第一轮start/service/ping/stop完成；第二轮start/service/ping后`T1_REQUEST_FAILURE authority deadline`。status1、signal/error null、timeout false（这是DOM4秒deadline，不是native20秒TIMEOUT）。第二轮尚未进入新增成功journal按钮阶段。
- 失败最后边界：missing recover→poll returned1000→storage enter/worker/returned0001→poll enter/worker，未见该poll returned。页面最后收到的是none，不证明此次poll已到页面。worker记录在50ms pacing/Bridge锁/真实写读之前，不能区分原生调度、争锁、Node响应、超时退出之间的具体卡点。与历史返回1110后无ACK不是相同已知边界。
- 第一轮到stop表明顺序自检中两个恢复及历史断言完成，但无最终`T1_RECOVERY_SOURCE_UNCHANGED`成功标记，不把首轮阶段进展认作整项通过。没有反复运行求PASS；未声称故障由新增journal或历史隐藏调度同一原因造成。
- `/tmp/moss-r22-mac.log`：非安装RUST_HOST_READY/APP_BUILT。
- `/tmp/moss-r22-full.log`：完整npm test1140/1140、55513.011292ms，零失败/取消/跳过。
- 最终相关/文档及diff检查结果见操作日志。退出后成功ps核对，未安装/替换产品或改真实数据权限配置。

## 结论和解除条件

热journal真实崩溃夹具、字节保护检查及页面自检接线已实现；本批UI整体实际验收失败，**不勾选完成**。需先定位当前authority等待链路，保留原期限及失败证据；之后需有当前实现完整WebView与源不变证据，物理操作另验。

历史第20轮停滞、后台长期功耗/稳定性、残留保留清理、异常I/O取消全负载、旧配置及加密历史迁移回滚生产单消费者仍未解决。真实聊天唤醒连续语音ASR播报恢复监听、右Ctrl听写插入复制Esc焦点权限互斥、项目Codex原聊天交接微信默认Beam弹框默认关闭HTTP/HTTPS浏览器语音、参考体验托盘穿透多屏DPI睡眠性能、付款真实页面手机实收焦点保持、可信运行时macOS正式分发授权安装回滚Windows构建打包真机全部继续。T1未整体验收、完整新版未交付、未安装，不恢复已删除面板，不动.local/。

最终增加失败验收文档守卫后，相关108/108、589.392292ms（/tmp/moss-r22-final-related.log），最终完整1141/1141、75864.336584ms（/tmp/moss-r22-final-full.log）。1140是之前的完整运行，不混淆测试数量。
