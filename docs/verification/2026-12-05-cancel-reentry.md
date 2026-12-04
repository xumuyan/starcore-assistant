# SC-20261205-014：取消回调重入与独立故障处理

起点ef1636cd521c24619ee4250f0018bcfd3acc8dd0，跟踪工作区干净、原.local/未读。125原137/1768/187、debug6.91s/两轮WebView成功记录已读复用；其push128/query128低速失败保留。本轮remote-before status128低速10秒，没有实时哈希。用户所附审核仅为历史材料，未冒充本轮独立执行或成功goal_verdict登记；123–125本地提交保留。

## 实现

cancel先预约generation并捕获旧controller，然后清除服务上的controller/busy/playing，再调用旧abort。abort或stopAudio回调重入新请求后，旧取消不再发后续stopAudio/state，也不改新归属。每个仍适用的abort/stopAudio/state步骤独立try；第一个同步异常（包括undefined）保存，最后原样抛出。普通cancel仍同步，正常armed/idle与一次abort行为兼容。

## 测试

新增12项3000ms临时真实加密SQLite/合成fetch测试，不读生产数据、不请求供应商。首批旧10项9失败/1通过、175.02175ms/1，普通取消原本通过不冒充红测试。修复后相关151/151、1616.952417ms/0，最终153/153、1630.551083ms/0。原始/private/tmp/moss-r126-{red,related,related-final}.log/.exit。

覆盖真实AbortController abort监听器重入新text、stopAudio重入、新controller/busy和历史保留、旧事件抑制；abort同步Error/undefined仍完成当前stop/state；stop/state故障第一异常保留；三处同时失败保留undefined；abort/stopAudio嵌套cancel只保留当前通知；正常armed一次abort；abort重入后再抛undefined不清新owner；只有state故障正常传播。真实EventTarget监听器异常不是同步abort抛错，本批同步故障注入不代表异步监听器异常已处理。

## 限制与完整范围

cancel仍同步，不是全服务async drain或真实资源释放确认；事件已发出、历史已写入不回滚。configure/sleep/clear调用cancel后的自身后续动作、全部ASR回调、已开始Codex投递、异步监听器异常和永久不结算工作仍待完善。此次不解除任何生产拒绝保护。

完整T0–T4/B1–B8范围不变：真实参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不读取真实配置模型音频聊天，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 最终实际结果

- debug7.16s/0，两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r126-build/webview）。未安装，不是物理语音或生产验收。
- 默认并发npm test1781/1781、176113.290083ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r126-full）。全量后仅文档/当前计划结果文字更新。
- 再读实际源码确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；没有将阶段勾选完成。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
