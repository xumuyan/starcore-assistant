# 启动取消前预约关闭完成状态（SC-20261204-077）

北京时间：2026-12-04 23:56:42 +08:00读取结果。

## 原记录与发布

112轮起点754fe07763c548b6bfaf28ccaee29e15cdad8ebe，跟踪干净，原.local/未读。直接核对111的相关46/46、710.306125ms/0、完整1581/1581、192228.766ms/0、最终文档173/173、552.912708ms/0、debug5.33s与两轮实际WebView成功；未重复未变操作。本轮live远端ff697d7/0，普通push ff697d7..754fe07成功/0，独立remote完整754fe07763c548b6bfaf28ccaee29e15cdad8ebe/0（r112-push-existing/remote-existing）。SC076发布恢复，历史网络失败不改写。

## 复现与必要修改

close之前先startupAbort.abort再预约closing，abort监听器可同步重入；新增测试通过临时加密SQLite和真实AbortSignal同步事件调度复现不同close Promise/重复cancel。测试仅mock AbortController.prototype.abort来安装一次监听器，随即调用原始abort，不增加生产注入接口。其他两个用例在原始abort后合成抛undefined/Error，旧close同步抛出，未走cancel/drain。旧实现3项全失败、180.046375ms/exit1（r112-red）；不是原生abort真实故障证明。

修复先建立closing/completion和错误记录，再独立try startupAbort.abort及service.cancel；同步失败保留首个值（包括undefined），不会跳过starting/pending等待、keys清理和DB关闭。监听器重入获得同一Promise；失败close同样稳定复用。原SC076的一次性releaseService和cleanup错误保留不变。

## 验证

- 相关49/49、1034.166959ms/exit0（r112-related）：原关闭、启动失败、配置/聊天drain和request-session，加3项abort归属测试。测试保持3000ms；在途工作未settle时不得清DB、不得完成，终止后检查cancel/DB各一次、keys清空与phase closed。abort错误优先于后续合成cancel/DB错误。临时DB在注入关闭错误前实际close，避免假装释放未知资源。
- debug重建6.83s/0（r112-build），两轮实际WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r112-webview）。无Swift/Rust源改动，不重复未变mac构建。
- 完整默认并发npm test和最终docs随后记录；提交前git diff --check。

## 证据边界与遗留

仅捕获abort调用同步抛错；真实EventTarget将监听器抛错异步报告的路径不由try/catch保证。测试不是原生崩溃/设备语音/网络实收验收。永久未settle任务、异步cancel与forced-stop策略、总资源和实际释放仍待验证；phase closed只是退休，失败不代表成功释放。构造失败前资源归属、字符串物理清零未解决。

完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍有缺口。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。

证据/private/tmp/moss-r112-*.log/.exit。不读.local/或真实配置聊天、不安装，无goal_verdict调用或登记，不编造调用ID。


### SC077 完整回归结果

北京时间：2026-12-05 00:00:41 +08:00读取默认并发npm test：1585/1585、184611.063084ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r112-full.log/.exit）。初始文档174/174、698.307542ms/0；最终文档更新后检查，提交前git diff --check。旧实现3项失败保留，相关49/49、debug6.83s/0、实际两轮WebView PASS/源未变不重复。不是原生监听器异步异常或真实设备验收；完整新版未交付/未安装，范围不缩小。对应本条所在提交fix: [SC-20261204-077] reserve close before startup abort；本批推送和远端核对在提交后执行，不预先记成功。
