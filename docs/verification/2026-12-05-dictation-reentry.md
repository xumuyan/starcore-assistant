# SC-20261205-023：听写通知重入与串行准备归属

北京时间2026-12-05 05:53:33 +08:00。起点ed53b58ec2ff4843cf042b9e25046d9a693b564d，跟踪工作区干净，原.local/未读取未改。读取上批成功退出码、push0与精确remote-final记录复用，不重复已成功操作；用户附独立验收只为历史材料。本轮无goal_verdict工具，不声称成功登记。

## 实现与问题

DictationService.begin先预约prepare及this.tail，再发送loading通知。旧实现若loading回调取消A并begin B，外层A回来后会覆盖B的tail，A的返回可能等待B，drain则可能漏掉B正在进行的prepare。现在旧操作等待自己的prepare，新操作按先前tail排队，取消不会让已开始的准备或识别提前释放。

loading/recording/transcribing/polishing通知纳入各自错误处理。recording后核对当前会话才发dictationReady，ready回调后再核对返回值；transcribing/polishing后核对当前会话才启动识别或网络。当前通知抛错会按原有阶段失败处理；polishing通知失败保留原文并提示一次，不发起网络、不重试。旧回调取消并启动新会话后抛错，不能清除新会话。通知ACK不代表物理收音或用户已读。

## 测试

新增18项合成DictationService测试，3秒test截止不放宽。加载/录制/识别/润色回调取消，可选立即新会话；各通知抛undefined；ready回调取消；loading重入的实际门控prepare与drain；旧通知取消并重入后抛错。临时PCM/合成ASR/合成fetch，未读取真实模型音频、无供应商调用。

修复前首批15项：7失败/7通过/1超时取消，3095.061417ms/1。超时为loading重入导致旧begin等待新会话未释放prepare，保留失败证据；不是通过。修复后相关70/70、718.99475ms/0。补充重入抛错及host/HTTP/capacity/async-cancel链路后，最终相关96/96、3124.686916ms/0。原始/private/tmp/moss-r137-{red,related,related-final}.log/.exit。完整回归结果后填。

## 验收边界

本批不处理任意settings/keys getter重入、同ID跨会话归属、abort事件异步异常、通知再次抛错的主错误聚合。cancel仍同步；drain要求调用方先停准入；永久不结束的原生/HTTP仍会等待，无超时假完成。模型加载与ASR为合成门控，不是有效模型或物理麦克风/安全跨应用插入验收。

assistant-dictation由assistant-dictation-host和assistant-host使用；桌面sidecar入口service-bootstrap/restore-worker-entry不导入此模块。未修改React/原生/嵌入服务，沿用未受影响的既有debug/WebView及115原生成功证据，不重复构建或安装。

完整T0–T4/B1–B8范围保留：参考视觉焦点穿透、多屏/DPI/Spaces睡眠/性能/键盘VoiceOver，正式服务单消费者、生产配置加密历史迁移备份回滚，真实唤醒连续对话声音字幕右Ctrl听写安全写入，完整历史设置，供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收，永久阻塞总资源长稳断电恢复，许可持久源码分发签名公证更新信任、macOS安装与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在。T1未整体验收；完整新版未交付/未安装。

完整结果：npm test一次、默认并发/原截止，1933/1933、182844.33375ms/0，零失败/取消/跳过/todo。原始/private/tmp/moss-r137-full.log/.exit。本轮live remote-before status0精确ed53b58ec2ff4843cf042b9e25046d9a693b564d；git diff --check及两改动JS语法检查通过。仅回填文档后执行最终文档检查，不重跑未变实现。

文档197/197、626.529167ms/0，差异检查通过；本条所在提交 fix: [SC-20261205-023] preserve dictation ownership across notifications。提交后普通push与独立remote按实际结果报告，不预写成功。
