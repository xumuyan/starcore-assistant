# SC-20261204-004 聊天配置占槽与排空

## 起点

第37轮起点b585b26d33a8d567c167875e7deaf5c7b9fbcf72，跟踪干净仅原.local/。读取规则计划日志，查无适用嵌套规则。只读远端精确同HEAD，不重推旧提交。核实上轮audit-full1192/1192、66353.717583ms；原执行1192/1192、68466.347667ms及历史监督/外层/WAL/播放初始化失败同时保留。纠正上轮口头“只读Buffer”：Buffer视图本身可写，仅认证代码未写且测试核对字节不变。

## 产品修复

service-adapter.configureChat原来在await service.configure前开启network，未预留pending；同步配置事件可以重入文字/配置/历史，close不等待配置，在将来异步配置或受控异步依赖下可能提前关闭DB且晚到configure重新赋凭据。

现在先验证并快照enabled/key/model，设置configuring、关闭network并预留pending，再微任务执行；使用同一generation/activeGeneration阻止旧事件，执行前与await后检查phase与代际。成功后才发布网络状态，失败或退休清空service.keys并保留原错误；finally释放pending及活动代际。cancel在配置期间关闭网络/清空当前凭据，不提前释放slot。close沿用实际pending排空后关闭DB/清钥匙，不新增超时/重试或配置持久化。普通文字取消仍保留已经启用的会话配置，未扩大到全局清空。

初始/最终configure事件仍是原事件协议，不添加跨IPC字段。取消不是回滚：已执行的model配置可保留，但network关闭、凭据清除；不声称事务撤销或安全堆擦除。成功发布状态的同步回调仍可随后取消，此时状态快照按当时phase/network返回，不承诺网络必定保持启用。主request-session串行逻辑不替代适配器自身的重入/close所有权。

## 测试与变化构建

新增test/desktop-config-drain.test.mjs：真实AssistantService/临时加密DB，受控Promise只暂停configure，不访问外部网络或真实密钥。验证6项：预留slot阻止文字/历史/二次配置；参数快照不受调用者变更；实际完成前network=false；cancel/close期间非合作configure真正返回前DB保持开启且close不settle，晚到凭据最终清空/配置事件抑制；错误身份保留且释放slot；实际同步configured回调重入被拒、close排空；预派发取消不调用configure。测试释放受控任务再await close后删除目录，包装恢复；sink内观察错误在外层断言，避免sink吞异常使断言失效。

修改前/tmp/moss-r37-before.log原5项0通过/5失败、560.412834ms，暴露早期开网、缺少取消拒绝和部分凭据残留；首次改后相关31/31、676.088417ms。加预派发取消与调整重入断言后/tmp/moss-r37-related2.log32/32、610.1885ms。原真实本机HTTP取消/关闭及request-session身份检查同时通过。受控暂停不是真实提供商配置或硬件I/O验收。

产品变化验证/tmp/moss-r37-rust.log58/58、5.06s；/tmp/moss-r37-build.log Tauri调试50.20s；唯一该构建/tmp/moss-r37-webview.log两轮start/service/ping/stop及T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS（含配置启用/禁用自检与历史ACK）。未改Swift/Rust原生源码，不重复旧Mac/T0/exit或安装。真实网络默认关闭，不用合成密钥向外部提供商发请求。完整回归另记。

## 完整目标

T1未整体验收、完整新版未交付、未安装。继续恢复全负载与历史间歇超时、后台功耗异常I/O取消退出残留；旧配置加密历史迁移回滚生产单消费者可信运行时许可；真实聊天唤醒连续ASR播报隐藏退出恢复监听；右Ctrl听写安全写入复制Esc焦点权限互斥；统一历史设置项目Codex原聊天交接微信默认Beam受限浏览器语音；参考动效托盘穿透多DPI/Spaces睡眠；付款真实页面手机实收焦点；macOS正式签名公证授权安装回滚和Windows构建打包真机。真实数据配置权限/.local/不动，不恢复已移除工作台导航。不能将配置排空修复当作上述完整目标完成。

## 最终回归未通过

相关含文档106/106、399.132042ms。完整/tmp/moss-r37-full.log1199项：1197通过/2失败/0取消、66702.686959ms。本批6项配置测试通过；最大行累计authenticate2818/complete11518ms、worker receipt7983/exit8030ms，最终sqlite50012/1025ms、crypto250000/1716ms、yield912/3192ms，外部8秒采样在receipt之后active0/idle0与cpu-unavailable不代表无工作。失败1：旧restore-phase-metrics测试用/yield=[3-9]\//拒绝实际合法yield=10/75（crypto645），诊断断言错误，不是认证失败。失败2：rust-chat-lifecycle启动moss-host报ENOENT（75.933792ms），未到业务断言；之后ls见文件存在，不足以认定构建竞态根因。

原始失败保留，不重复不变代码求PASS。诊断断言将在独立逻辑批次修正，不混入本配置修复。本批不是完整回归验收通过。成功进程快照/tmp/moss-r37-after-full.txt保留，未结束既有服务。
