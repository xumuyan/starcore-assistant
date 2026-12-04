# SC-20261205-017：监听事件回调后的归属

起点fe883c25184877c6aa3d8571b56b3e2d4e889463，跟踪工作区干净，原.local/未读。128原150/1813/190、debug8.82s/两轮实际合成WebView成功记录已读复用；其普通push0与独立远端精确fe883c2成功记录保留。本轮remote-before128低速10秒/RPC failed，没有新哈希；未重复补推128。用户附审核为历史材料，不冒充本轮执行或成功goal_verdict登记。

## 实现

setAssistantListening区分owner/generation归属与listening状态。关闭监听在cancel前预约其下一代身份，取消回调若开启新监听或改变generation，旧关闭流程不再休眠或发送capture:false。开启监听在armed回调后检查current再发capture:true；失败流程设置listening=false后，capture:false和error-state回调后分别检查owned再发布后续错误。不能用listening判断失败流程归属，因为当前失败本身已将其关闭。

## 实际测试

新增12项各3000ms测试，临时真实加密SQLite/合成准备结果或缓存就绪，不加载模型、不用麦克风、不联网。旧首批9项7失败/2通过、135.431708ms/1，正常路径原本通过不冒充红测试。修复后相关115/115、1205.962875ms/0，最终118/118、1323.150042ms/0。原始/private/tmp/moss-r129-{red,related,related-final}.log/.exit。

覆盖armed回调disable/cancel/configure不再开启旧capture；关闭时真实abort/stopAudio回调重开监听保留新wake和唯一capture:true；准备失败后capture:false或error-state回调重开监听，旧错误不覆盖新状态；两个失败通知回调cancel抑制旧后续；正常启停capture顺序/wake复位、正常准备失败；关闭时同步取消抛undefined原样传播且不虚报采集已停。

## 限制与完整范围

cancel仍同步；关闭依赖其一次自增契约。采集事件不是物理麦克风状态ACK，异常返回不能证明采集已停止；事件已经发送不回滚。本批不是完整异常恢复、全部getter/回调、有效模型/真实音频、永久阻塞/全服务async drain验收。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 最终实际结果

- debug6.99s/0，两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r129-build/webview）。未安装，不是物理采集或生产验收。
- 默认并发npm test1826/1826、190913.209417ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r129-full）。全量后仅文档/当前计划结果文字更新。
- 再读实际源码确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；没有将整阶段勾选完成。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
