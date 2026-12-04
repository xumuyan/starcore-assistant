# SC-20261205-018：已派发Codex的结算归属

起点4b6106ea5cef5888f09d8c187cb78bd07cb4546a，跟踪工作区干净，原.local/未读。129原118/1826/191、debug6.99s/两轮实际合成WebView成功记录已读复用；129push128低速失败、final查询ETIMEDOUT。本轮remote-before status0确认远端fe883c25184877c6aa3d8571b56b3e2d4e889463，第129轮缺失。用户所附审核是历史材料，不冒充本轮执行或成功goal_verdict登记。

## 实现

codex捕获调用代次。已经派发的submit仍等原Promise结算并保存任务回执；退休请求不再追加聊天记录、消息或状态，也不清除新请求busy。当前确认在record和message回调后重新检查归属。异常路径重读任务日志并保留观察器已写入的running/completed/failed与turnId，其余状态保留当前字段改为uncertain；不重发任务。

## 实际测试

新增15项各3000ms测试，临时真实加密SQLite、临时合成runtime-settings与任务日志、可控submit Promise，无真实Codex进程/网络/聊天数据。旧首批11项9失败/2通过、258.5695ms/1，正常路径已通过不冒充反例。相关114/114、767.344667ms/0，最终118/118、734.382375ms/0。原始/private/tmp/moss-r130-{red,related,related-final}.log/.exit。

覆盖旧submit submitted/uncertain/reject结算不覆盖新聊天controller/busy/历史/事件；异常与成功各保留观察器running/completed/failed；clear后迟到确认不重建历史；确认record/message回调取消抑制后续旧效果；正常成功与throw undefined失败仍保留回执及当前通知；旧Codex finally不释放新Codex busy；任务日志不保存原始text/userText。

## 限制与完整范围

取消不撤回已派发任务，回执记录不受聊天取消回滚。cancel仍同步，代次不是全服务async drain或Codex停止协议。此批只处理派发后结算及确认回调；派发前metadata/record/state回调、直接并发调用codex、通知回调异常与存储异常的分类、日志跨进程竞争/原子状态迁移仍未完整处理。同步读取再保存不是跨进程事务；不声称真实Codex、微信实收或物理释放验收。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 最终实际结果

- debug7.57s/0，两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r130-build/webview）。未安装，不是实际Codex或生产验收。
- 默认并发npm test1842/1842、191142.175083ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r130-full）。全量后仅文档/当前计划结果文字更新。
- 再读实际源码确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；没有将整阶段勾选完成。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
