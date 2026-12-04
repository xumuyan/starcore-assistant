# SC-20261205-015：配置、休眠和清空的取消后归属

起点9614a7e981743f9b57b591edac50df65901bade2，跟踪工作区干净、原.local/未读。126原153/1781/188、debug7.16s/两轮实际合成WebView成功记录已读复用；其push128低速失败/query45秒ETIMEDOUT保留。本轮remote-before status0独立查询确认远端31979afd5e7cef268d9484e0dd426cef3e8ea22f，123–126四个提交未发布。用户附审核是历史材料，不冒充本轮执行或成功goal_verdict登记。

## 实现

configure、sleep、clear在调用同步cancel之前记住预期的下一代身份，返回后检查generation；abort/stopAudio/state回调若启动新请求、新配置或再次取消，旧操作不再覆盖配置密钥、不休眠新唤醒、不清空新历史。configure在configured与history回调后重新检查归属，取消后不继续发布旧history或读取targets。校验仍在取消前，正常配置和模型readiness失效、休眠/清空功能保留，取消异常原样传播。

## 实际测试

新增17项各3000ms临时真实加密SQLite/合成fetch测试，不读生产配置或发送供应商请求。旧首批14项10失败/4通过、216.003333ms/1，正常路径原本通过不冒充红测试。修复后相关158/158、1079.424625ms/0，最终161/161、1041.168083ms/0。原始/private/tmp/moss-r127-{red,related,related-final}.log/.exit。

覆盖三个控制方法在真实AbortController abort或stopAudio回调中启动新text，保留新controller/busy/历史/唤醒与原配置密钥；stopAudio/configured/history回调重入新configure，旧流程不覆写、不追加旧事件、不重复targets；configured后取消抑制后续发布，已应用配置保留；正常配置保留历史及key旗标/模型变更失效、正常sleep与clear、无效配置不取消活动任务；三个方法的同步取消undefined故障原样传播且无后续修改。

## 限制和完整目标

cancel仍同步；预期generation依赖其当前一次自增契约，不是独立事务/异步排空。已经发出的事件和已经应用的配置不回滚；清空仍是非事务DELETE/VACUUM，不是安全擦除。未处理任意对象getter/内存方法注入的全部重入、ASR回调、已开始Codex投递、异步监听器异常、永久不结算资源或全服务async drain。

完整T0–T4/B1–B8范围不变：真实参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不读取真实模型音频聊天，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 最终实际结果

- debug6.35s/0，两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r127-build/webview）。未安装，不是物理声音或生产验收。
- 默认并发npm test1799/1799、178057.09325ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r127-full）。全量后仅文档/当前计划结果文字更新。
- 再读实际源码确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；没有将整阶段勾选完成。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
