# 当前隔离历史显式清空（SC-20261205-002）

北京时间：2026-12-05 00:29:20 +08:00读取结果。

## 起点和范围

114轮起点e08f839a12160e3c2f801b0c2e999bb8d73c8150，跟踪干净，仅原.local/未读；复核113原相关58/58、1684.283375ms/0，完整1595/1595、176711.578458ms/0，最终docs175/175、640.543083ms/0、debug15.88s/两轮WebView PASS、普通push及独立remote成功，未重复未变操作。用户提供的独立审计不是新指令，本轮不调用或登记goal_verdict，不编造工具ID。

## 实现

React清空按钮默认不可操作，先离线、查询当前隔离编号并输入同一编号确认。controller拒绝缺少true确认/错误ID/并发；Rust Clearhistory闭合字段与bool、编号校验；sidecar验证精确字段/确认及请求身份再预约；adapter重新验证当前retained ID、离线和idle，预约pending后调用当前memory.clear()，清service.history，发history-cleared和空history，沿用严格revision/DOM ACK。不接受任意路径，不清其他会话，不删除目录/密钥/备份或生产数据。启动/恢复和状态发布均不会自动清空。两个恢复入口清确认草稿；只有成功事件清显示消息/关键词/导航/确认，点击或失败不伪装空历史。

取消在执行前会阻止删除；执行后取消不等于回滚。关闭等待pending，回调重入不能新发任务，关闭后事件被抑制。内置memory.clear的DELETE与VACUUM不是一个可撤销事务，后半失败可能已经删除；UI明确提示重新读取、不自动重试，不宣称失败无副作用。已有secure_delete与VACUUM也不等于SSD/快照/备份安全擦除。同步SQLite操作不具备中途取消或硬时间/RSS界限。失败后内存上下文可能仍旧，本批未建立物理清零证明。

## 验证和保留失败

- 首轮相关45项/41通过/4失败、620.0845ms/1（r114-related）：新测试临时库路径遗漏assistant子目录导致读取错误空库（2项），启动事件未清（1项），旧navigation reset计数2与新增第三路径不符（1项）。修正临时路径/观察窗口和预期，并保留两恢复路径检查；不是生产故障或全部红测。
- 修正后45/45、610.206958ms/0；补UI确认与成功后重置断言单独8/8、254.811834ms/0；最终相关46/46、651.779542ms/0（r114-related-complete）。真实临时加密SQLite检查其他会话保留、当前清空、后续可写、排队取消、拒绝错ID/联网/忙、失败前后无虚假成功、重入和关闭；注入删除前/后异常不是原生SQLite故障证明。
- 首次check-sidecar只报告status101/exit1，没有保存内部stderr；随后debug构建exit1保留E0004：request_check_trace未覆盖Clearhistory。补固定词表映射及不泄漏编号测试。直接cargo诊断调用等待构建锁，最终包含修正后新测试，72/72、5.29s/exit0（r114-rust-diagnostic），不将第一次缺失stderr追认为已捕获。
- npm run build:mac:check输出APP_BUILT/RUST_HOST_READY、exit0（r114-mac），仅构建未安装。最终debug/WebView与完整回归后记。

实际WebView自检仅在最后恢复的合成副本上输入当前编号清空，再读取为空；原retainedCheck与WAL/journal源保留供第二轮恢复，并继续验证source unchanged。不是物理键盘/VoiceOver/生产清理验收。

完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实配置加密历史迁移备份回滚、唤醒连续对话声音字幕右Ctrl跨应用听写、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装及Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。

原始证据/private/tmp/moss-r114-*.log/.exit。提交主题feat: [SC-20261205-002] add confirmed isolated history clearing；本条所在提交。


### 最终验证补记

北京时间：2026-12-05 00:33:59 +08:00读取结果。最终debug49.15s/exit0（r114-build-final），两轮实际WebView含确认清空/重读为空、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0（r114-webview-final）。默认并发完整npm test 1604/1604、185815.014958ms/exit0，无失败/取消/跳过/todo（r114-full）。初始文档176/176、1084.082625ms/0，最终文档修改后再检查；git diff --check提交前检查。没有重复113未变成功操作，保留本轮初始失败。确认草稿两个恢复入口均清除，最终构建含此修正。只在临时隔离数据库/合成恢复副本执行；未读.local/或生产数据、未安装。完整目标未交付，T1未整体验收。普通push及独立远端哈希核对在提交后执行，不预先填写成功。
