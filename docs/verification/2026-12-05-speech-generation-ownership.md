# SC-20261205-009：声音输出取消归属

## 实现

AssistantService.speak在入口冻结本次controller，以generation、本次controller.signal与Fish合成的组合signal检查当前归属。过期入口不触发系统朗读或Fish；缺key/error回调后再次检查，取消或开始新播放后不追加旧fallback；synthesizing回调后复查，不借新controller发送旧付费请求；成功body及fallback前检查组合signal，忽略abort的响应也不能播放。保持系统声音、Fish正常播放、缺key/服务失败单次回退、提醒独立开关兼容；45秒超时与20MiB响应检查未变，无新增付费重试。不改cancel同步契约，不开放新壳audio/Codex。

## 实际证据

- 起点7b102b1cc9382f8dcf7df0546edbd11644cf2976，跟踪干净，仅原.local/未跟踪且未读。120原完整1690/1690、build/WebView/push/独立exactremote成功记录已读复用，未重复成功操作。comm筛选无git-remote-https或moss-desktop-probe匹配，不等于全系统无残留。最初猜测测试文件名不存在，随后rg定位reminder.test.mjs及rust-fish.test.mjs；只读失败无副作用。
- 先行12项7失败/5通过、247.325542ms/exit1（r121-red），系统过期入口、缺key与HTTP错误取消回调、synthesizing替换controller、取消提醒系统播放、取消answer系统播放、忽略abort的body均复现失败。旧Fish过期入口/提醒因null controller未发网也通过，不能冒充失败。
- 修复后相关70/70、595.035583ms/0（r121-related）。
- 最终80/80、1401.36475ms/0（r121-related-final）；14项generation与2项真实本机HTTP新增测试。包括Fish45秒组合信号模拟abort、错误回调启动新系统播放只播一次、当前system/Fish success/failure不重试兼容。
- HTTP头/体两阶段使用真实fetch/arrayBuffer/abort，等待response close，故意延迟包装层拒绝至新preview已开始；旧任务不得再发事件/清除新controller/busy，只有新body触发一个play。新请求body受控、合成音频字节不是可播放模型音频；不连接真实Fish。各5000ms，generation各3000ms；结算所有任务、关server/DB后移除临时根。
- 原始日志 /private/tmp/moss-r121-{red,related,related-final}.log/.exit。构建WebView/完整及文档另记实际结果。

## 边界与剩余完整目标

cancel仍同步；取消不等于完成或物理资源释放。本批只管speak边界，不修复answer回调之后的历史/唤醒状态写入，不把所有service事件重入、并发容量、Fish流式大小限制、永久阻塞/全资源drain视为完成。arrayBuffer仍整包分配后检查20MiB；本批不声称总RSS有界。真实供应商TLS/TCP-RST、麦克风、有效本地模型、系统扬声器及跨应用输入未验收；合成HTTP/事件并非真实声音验收。

T0–T4/B1–B8完整范围不变：唤醒连续对话声音字幕右Ctrl跨应用听写，完整历史设置，生产配置加密历史迁移备份回滚与单消费者，供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收，参考视觉焦点穿透多屏DPI/Spaces睡眠/键盘VoiceOver，长稳永久阻塞总资源断电恢复，完整许可持久源码分发来源签名公证更新信任，macOS正式安装回滚和Windows独立真机仍待验收。audio: false、codex: false、bundled runtime not available仍在，T1未整体验收，完整新版未交付/未安装。未读.local/、生产配置/模型/聊天；未安装替换应用，未成功登记goal_verdict。

## 最终执行结果

- debug8.69s/exit0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r121-build、webview）。未安装，不是真实声音设备验收。
- 默认并发完整npm test1707/1707、215276.433375ms/0，0失败/取消/跳过/todo（r121-full），本轮一次完整回归，不调整预算并发。全量后仅文档与当前计划结果文字更新。
- 无Swift/Rust源码改动，复用115原生成功记录；本轮受影响嵌入JS重新构建/实际WebView。
- live remote-before status128，低速10秒失败，无当前远端哈希；120成功exactremote记录是历史证据，本次不冒充成功。提交后普通push与独立查询另据实际结果。
