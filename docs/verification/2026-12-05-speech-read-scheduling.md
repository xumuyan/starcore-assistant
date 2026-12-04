# SC-20261205-011：语音响应读取让出事件循环

本批起点31979afd5e7cef268d9484e0dd426cef3e8ea22f，跟踪工作区干净，原.local/未读。第122轮原始99/1727/184、debug7.79s/两轮WebView与普通push0、独立远端exact31979af成功记录已核实复用；不重复成功操作。用户所附独立验收仅为历史核对，不代表本批新执行或goal_verdict登记。

## 行为与验证

readSpeechBody每64次read后await node:timers/promises.setImmediate，再检查signal才继续下一次read。空块也计数，使已解决Promise的连续读取不再无限独占微任务；正常有限小响应不新增等待。保留45秒截止、20MiB边界、字节顺序、一次cancel/release和主因优先，不重试供应商。

新增6项测试均采用有限burst，旧实现失败后可自然退出，不靠放宽测试预算或无限挂起：空块/单字节的immediate取消、两者timer取消、取消清理单独延迟、4096合法单字节读取期间其他任务进展及完整字节相等。每项3000ms。旧实现6/6失败、453.628667ms/1；修复后相关105/105、1483.024333ms/0，包含122真实loopback和121过期播放等回归。原始/private/tmp/moss-r123-red.log/.exit、related.log/.exit。

## 边界

64次是调度批次上限，不是墙钟延迟SLA；单个read/cancel永久不结算、同步底层调用阻塞、恶意无限数据流没有因此自动终止。不引入误报完成的超时清理。有限合成burst不能证明所有真实供应商行为。20MiB累积缓冲不是总RSS上限；base64/事件/原生播放及并发旧请求仍需总资源策略。cancel仍同步，未实现全服务异步drain；回调后answer历史/唤醒重入仍未验收。

完整T0–T4/B1–B8范围保持：真实视觉焦点穿透多屏/DPI/Spaces睡眠与键盘VoiceOver、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、历史设置、生产配置加密历史迁移备份回滚及单消费者、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、完整许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立真机。audio: false、codex: false、bundled runtime not available仍保留；T1未整体验收，完整新版未交付/未安装。没有读取生产配置、音频、模型、聊天或.local/，没有安装替换生产应用。原生源码未变，复用115原生成功证据；本批嵌入JS重建/WebView和完整回归结果另据实际输出记录。

## 最终实际结果

- debug7.48s/0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0，未安装（r123-build/webview）。
- 默认并发完整npm test1734/1734、181351.031875ms/0，0失败/取消/跳过/todo；本轮一次全量，无预算放宽（r123-full）。全量后仅文档及计划结果文字更新。
- 源码重新核实service-adapter audio:false/codex:false，runtime非debug拒绝bundled runtime not available，非macOS isolation拒绝platform isolation not implemented，仍是完整交付阻塞。
- 普通push与独立远端精确哈希查询在提交后执行，不预填发布成功。文档检查与差异检查见最终日志。
