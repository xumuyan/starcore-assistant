# SC-20261203-017 业务按钮串行IPC就绪与受限失败诊断

## 继承的失败

当前起点a2ff347ed0725ae0dbb8dab2c5aa33dfd9de0dab；用户提供的第17轮独立验收在首轮start/service/ping后FAIL，退出1、timeout=false。已读取/tmp/moss-r17-audit-webview.log，与用户记录一致。执行阶段旧PASS不覆盖独立FAIL。初始已跟踪干净，仅原.local/，成功ps未见本任务残留；本轮不重复上轮已核实的push或安装。

## 定位与修复

先只增加自检分步异常包装，既有sidecar_check_finish可选Failure诊断：闭合stage/reason枚举、deny_unknown_fields、仅settings、显式debug macOS自检临时根、仅失败非exit模式。WeakMap只接受本模块创建的异常，原Error.message/stack/输入/路径/ID/密钥/聊天内容不序列化；未知异常为固定rejected。不新增IPC权限或自动功能。runner仅输出固定白名单标记，原PASS步骤精确比对/64KiB/30秒与失败上限12标记保留。

诊断版构建1m03s后一次实际WebView失败：

```
T1_WEBVIEW_STEP start
T1_WEBVIEW_STEP service
T1_WEBVIEW_STEP ping
T1_REQUEST_FAILURE resend deadline
T1_WEBVIEW_CHECK FAIL
```

退出1、signal/error=null、timeout=false，日志/tmp/moss-r18-webview.log。这指向最后一次重发的4秒DOM等待超时；不等同3秒IPC超时，不证明全部历史失败根因。没有原版重试到通过。确认ps无任务残留后修改实现。

确定性控制器测试复现：Poll在途→用户cancel排队→Poll回复completed/active=null→finally发出排队cancel IPC。此前UI仅看active/queued，可能显示发送可用；实际controller busy仍true，下一次text返回false。这是业务按钮可用性缺陷，不只是测试等待问题。

controller新增transportPending本地状态：open/command进入时置true，reply发布时保持true；finally若已同步串起cancel/ACK则不置false，直到真实IPC返回且未串起下一请求才公开false；error进入不可用状态。所有空闲限定业务按钮（发送、配置、历史、storage/restore/recover）同时等待transportPending=false。取消按钮仍依赖active，保持在途cancelIntent可用，不阻塞取消、不提前ACK、不释放服务端operation/drain。原wait/ackIntent/原始event对象验证、微任务/native50ms poll不变；无重试、不放宽3秒/500ms/4秒/20秒/30秒期限。

## 验证

- 修改前新控制器断言失败undefined≠true（/tmp/moss-r18-before.log）。修改后排队cancel持忙、实际回复后重发成功；ACK重入链不短暂公开idle、全部业务按钮接线及cancel可用覆盖。
- 最初修改相关20/21：既有foreign-response发布次数断言失败6≠5；错误状态直接同时清除transportPending避免多一次冗余发布，原断言保留。相关38/38，追加测试20/20；最终集合和全回归见operatelog。
- 修改实现后Tauri重新构建6.38s成功；一次实际WKWebView两轮PASS（/tmp/moss-r18-webview2.log）。这是不同实现的验证，不删除前次失败，不声称所有历史FAIL/TIMEOUT根治。
- Rust/真实子进程IPC51/51、4.83s和T1_SIDECAR_TRANSPORT_PASS；新增诊断枚举未知值/额外payload拒绝测试。
- 因有原生源码改动，执行Mac非安装构建，RUST_HOST_READY/APP_BUILT；不安装、不替换旧产品、不授权权限、不调用真实付费服务。

## 验收边界及下一步

诊断仅在异常正常返回renderer时有效，若renderer/native失去进度仍可能只收到原TIMEOUT粗标记；没有新增逐条业务日志。单次PASS不等于稳定性矩阵或物理输入验收。成功WAL恢复按钮实际路径仍未完成，真实SIGKILL/worker/打包侧的成功不代替UI成功。

T1未整体验收、完整新版未交付、未安装。完整目标不缩减：成功恢复按钮/完整负载异常I/O、崩溃残留保留清理/超限导出、旧设置加密历史迁移回滚/生产单消费者，真实服务商对话/唤醒连续语音ASR播报/退出恢复监听/右Ctrl听写插入复制Esc权限焦点互斥，项目/Codex原聊天交接/微信/默认Beam完成弹框/默认关闭HTTP/HTTPS浏览器语音，参考动效/托盘穿透焦点多屏DPI睡眠性能生命周期，付款页面触发手机实收焦点保持，可信运行时macOS正式分发授权安装回滚/Windows构建打包真机均待完成。不恢复已批准移除面板，不改真实配置数据权限或.local/。
