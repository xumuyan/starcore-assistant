# SC-20261205-016：ASR回调后的归属检查

起点b4f7d8276dbc7037366c1d0e9790b7ce1bc4a432，跟踪工作区干净，原.local/未读。127原161/1799/189、debug6.35s/两轮实际合成WebView成功记录已读复用。本轮remote-before status0独立确认远端精确b4f7d8276dbc7037366c1d0e9790b7ce1bc4a432，123–127五个提交已同步，不重复补推。用户所附审核为历史材料，不冒充本轮执行或成功goal_verdict登记。

## 实现

prepareASR在loading回调之后、原生load之前重新检查generation/modelPath；asr-ready回调之后重新判断返回值。audio尊重prepareASR的false，在transcribing回调后检查generation/listening再派发transcribe；唤醒listening提示后检查再发earcon；错误回调后检查generation再发error状态。已经开始的load/transcribe仍等待原Promise结算，asrBusy不提前释放。

## 实际测试

新增13项各3000ms测试，临时真实加密SQLite、22字节synthetic invalid GGUF文件、合成ASR，不读取真实模型或麦克风，不执行有效模型推理，不发送供应商请求。旧首批11项9失败/2通过、204.313084ms/1；正常路径原本通过不冒充红测试。修复后相关148/148、1474.728125ms/0，最终150/150、1447.892167ms/0。原始/private/tmp/moss-r128-{red,related,related-final}.log/.exit。

覆盖loading回调cancel/configure阻止旧load；ready回调cancel/configure返回false并保留新模型readiness失效；transcribing回调cancel/configure/关闭监听阻止推理；唤醒提示回调sleep抑制旧earcon；error回调cancel抑制旧error状态；正常加载/唤醒/缓存和当前失败行为；已开始识别取消后asrBusy保持，第二段音频被拒绝，实际resolve/reject后才释放且不发布旧结果。后两项是保留行为验证，不宣称新实现了异步drain。

## 限制与完整目标

cancel仍同步；本批只覆盖指定ASR事件回调边界，不是所有getter/抛错/已开始Codex投递/异步监听器异常处理。没有强制中断原生推理，没有解决永久不结算Promise、总资源上限或全服务async drain；准备成功的旧缓存不因普通cancel自动卸载；事件已发布不回滚。不是有效模型、麦克风、真实声音播放或原生物理释放验收。

完整T0–T4/B1–B8范围不变：参考视觉焦点穿透、多屏/DPI、Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。原.local/未读未改，不安装生产应用。

无Swift/Rust源码改变，复用115原生成功记录；本批受影响嵌入JS构建/实际WebView及完整回归按实际结果追加。

## 最终实际结果

- debug8.82s/0，两轮实际合成WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r128-build/webview）。未安装，不是物理声音或生产验收。
- 默认并发npm test1813/1813、173730.954166ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r128-full）。全量后仅文档/当前计划结果文字更新。
- 再读实际源码确认audio:false、codex:false、bundled runtime not available、platform isolation not implemented仍在；没有将整阶段勾选完成。
- 提交后普通push及独立查询按实际输出核对，不预填发布成功。
