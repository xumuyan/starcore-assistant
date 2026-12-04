# SC-20261205-019：Codex派发前的归属检查

起点c7e9693bc8785257e682b75fb24769fa7910f2d5，跟踪工作区干净，原.local/未读。130原118/1842/192、debug7.57s/两轮实际合成WebView/push0/独立远端精确c7e9693成功记录已读复用。本轮remote-before128低速10秒RPC failed，没有新哈希，不重复补推130。用户附审核是历史材料，不冒充本轮执行或成功goal_verdict登记。检索remote-worker.mjs发现该路径不存在，实际检查remote-store.mjs，不当作产品失败。

## 实现

codex在getThread与memory.context之后核验generation；任务日志仍先于实际投递保存。record/user-message/executing状态移入try/finally，每个回调后重新检查归属。dispatched在调用submit前置true：未调用时，finally仅把仍为submitting的记录改成failed并明确“未投递”；调用后异常仍记uncertain，不推断同步throw没有外部副作用。错误通知抛出也执行未投递清理；内层finally只释放本代busy，清理写盘失败也不会跳过busy释放。已写历史/已发事件不回滚。

## 实际测试

新增16项各3000ms测试，临时真实加密SQLite、合成runtime-settings与任务日志，无真实Codex进程/网络/聊天数据。旧首批13项12失败/1通过、279.460834ms/1，正常路径已通过不冒充反例。相关118/118、732.007959ms/0，最终121/121、860.16775ms/0。原始/private/tmp/moss-r131-{red,related,related-final}.log/.exit。

覆盖metadata/context/record/user-message/executing回调cancel阻止submit；后3个回调各抛Error/undefined都会将任务明确标为未投递并释放busy；executing回调取消后开启新聊天，保留其controller/busy/事件；正常单次dispatch前日志仍submitting；user-message回调clear保留空历史；submit同步throw undefined仍uncertain；失败通知再抛undefined也清理未投递任务。复用130结算回归，已派发旧任务仍保存回执、不覆盖新聊天或观察器状态。

## 限制与完整范围

取消不撤回已派发任务；未投递状态不是历史回滚。cancel仍同步。generation不覆盖直接并发调用codex或任意getter回调；同步日志读取保存不是跨进程事务。清理写盘错误仍可留下submitting，需要恢复策略；复合错误首因保留、派发后通知/存储异常分类及完整drain仍未完成。不声称真实Codex、微信实收或物理资源释放验收。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 最终实际结果

- debug7.33s/0，两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r131-build/webview）。未安装，不是实际Codex或生产验收。
- 默认并发npm test1859/1859、190895.255709ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r131-full）。全量后仅文档/当前计划结果文字更新。
- 再读实际源码确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；没有将整阶段勾选完成。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
