# SC-20261205-020：保留已保存的Codex回执

起点09c2472bf51ce4b1c354b844345786ca7f7a5253，跟踪工作区干净，原.local/未读。131原121/1859/193、debug7.33s/两轮实际合成WebView成功记录已读复用；原push128、远端查询ETIMEDOUT已结束。本轮remote-before status0实时确认c7e9693bc8785257e682b75fb24769fa7910f2d5，第131轮缺失。用户附审核是历史材料，不冒充本轮执行或成功goal_verdict登记。

## 实现

codex在保存submit回执或读到观察器running/completed/failed之后设置receiptSaved。之后的本地record/message/state确认处理抛错，不再重写任务状态为uncertain；当前代只报告“Codex 回执已记录，但本地确认处理失败”，不重发。保存回执之前的投递/结果读取异常仍按未知处理，未投递清理与第131轮一致。旧代错误不覆盖新聊天busy/controller/事件。

## 实际测试

新增17项各3000ms测试，临时真实加密SQLite、合成runtime-settings与任务日志、合成submit Promise，无真实Codex/网络/用户数据。旧首批15项14失败/1通过、264.970208ms/1，正常transport rejection控制已通过。相关136/136、938.249959ms/0，最终138/138、780.421167ms/0。原始/private/tmp/moss-r132-{red,related,related-final}.log/.exit。

覆盖submitted/uncertain/failed回执分别遇到record/message/state抛错时保持原status/detail；观察器running/completed/failed保持turnId/detail；故障通知再抛undefined仍保留回执并释放busy；record取消开新聊天后抛错不覆盖新owner；正常transport reject仍unknown；回执status getter在保存前抛错仍uncertain；本地失败通知开启新聊天仍保留新owner。每次派发一次、不自动重试。

## 限制与完整范围

回执已记录不等于任务完成，不等于UI绘制/用户已读，也不证明物理资源释放。取消不撤回已派发任务，不回滚已有历史。receiptSaved只是同步日志操作返回后的进程内标记，不是fsync、断电持久性或跨进程事务；日志保存失败仍可能部分生效，未实现恢复/重试。任意getter重入、直接并发codex、复合错误首因与全服务async drain仍未完成，cancel仍同步。不声称真实Codex或微信实收验收。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 最终实际结果

- debug7.40s/0，两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r132-build/webview）。未安装，不是实际Codex或生产验收。
- 默认并发npm test1877/1877、186674.881584ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r132-full）。全量后仅文档/当前计划结果文字更新。
- 再读实际源码确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；没有将整阶段勾选完成。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
