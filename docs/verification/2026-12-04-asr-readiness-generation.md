# SC-20261204-052 ASR就绪与监听请求归属

北京时间2026-12-04 17:47:26 +08:00记录。第87轮起点9967509cd2839ef685a8737307dea7886102b45f，跟踪干净/原.local/；读规则PLAN日志/相关目录规则及选定进程。直接核对86轮原始11/1432/148与exit0，不重复成功测试。远端查询128，确认无遗留推送后普通补推低速25s超时128；GitHub API实时精确aab73bf2724a19e901a48b95f2754719d961ea52。SC051仍未发布，不冒充线上更新。用户验收/登记拒绝为历史报告，本轮无goal_verdict调用。

## 实际缺陷和修正

AssistantService.prepareASR原先await load后无条件发布asrReady，期间configure换模型/cancel/同模型configure都可以使完成属于过期配置。新测试实际服务、隔离临时加密存储、受控asr.load Promise；原实现3/3失败、182.190333ms/exit1。断言期望false在原实现返回undefined时失败，且代码检查确认原实现在返回前已经设置ready和发送asr；不是原生加载/麦克风复现。

加载前固定generation/modelPath，完成后两者必须仍匹配才发布ready；过期完成返回false，当前成功及缓存返回true。不取消实际native load、不提前释放资源，不引入队列或改变LocalASR的串行化。configure/cancel既有generation失效沿用。audio本来已有generation检查，本批不改其行为。

原host的listen仅看listening布尔值，旧请求失败可关闭后来新请求，旧请求成功可提前发送capture。提取小型setAssistantListening，WeakMap记录每个assistant的当前owner，结合generation及listening核对；过期成功/失败不发送capture或错误、不修改新请求状态。当前失败仍关闭capture并报告原错误；禁用保持cancel/wake.sleep/capturefalse行为。独立text/audio/cancel输入分发不串行化。prepareASR=false明确拒绝开启capture；兼容已有无返回值的注入对象。此helper只被旧host导入，服务源码仍由Tauri sidecar打包，所以重建嵌入源。

## 验证

9个新检查：三种失效后ready不发布且下一次实际load/缓存可用；停止重开时旧成功与旧失败均不干扰新请求；配置期间旧成功与旧失败不发采集或错误；当前失败保留关闭/错误；host接线源码检查。实际服务+合成ASR，无真实模型或麦克风；host接线为源码检查，不冒充完整host进程或物理采集验收。临时文件为合成GGUF标记，仅存在性检查，不传给原生解析；存储清理后删除临时目录。

- 相关测试96/96、593.169333ms/exit0（readiness/assistant/dictation/dictation-host/desktop-service-adapter）。
- 新debug构建4.86s/exit0；实际WKWebView两次start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS，exit0。无真实键盘/权限/语音/安装。
- 无Rust/Swift原生源变化，已有Rust69/mac构建成功复用，不重复不变原生检查。完整回归/最终文档后记。

本批不是历史74/76失败根因闭环。未解决host EOF process.exit drain、原生释放完成证明或新壳音频接线。没有移除任何预算/安全检查/默认关闭；真实配置/私有.local/生产应用不动。

## 全目标仍未完成

T0–T4/B1–B8、真实唤醒连续语音听写视觉桌面业务、新壳audio/Codex仍关闭、历史74轮11失败1取消/76轮3超时、长期保留断电、真实配置加密历史迁移备份回滚生产单消费者、默认Beam原Codex微信受限浏览器付款手机、SDK版权NOTICE/MPL完整许可及持久源码历史20全文422审查、最终来源签名公证更新信任、macOS正式安装Windows独立构建封装真机仍缺证据。T1未整体验收，完整新版未交付、未安装，release关闭。

### 第87轮实际完整结果

北京时间2026-12-04 17:50:04 +08:00记录。文档149/149、623.3975ms/exit0；完整默认并发npm test 1442/1442、76384.671708ms/exit0，无失败取消跳过。原3项失败记录保留；没有关闭历史74/76稳定性问题。本批真实debug构建与两次WebView循环通过；这不是新壳语音/物理设备/安装验收。

原始日志/private/tmp/moss-r87-repro.log/exit、related.log/exit、build.log/exit、webview.log/exit、docs.log/exit、full.log/exit。当前SC051普通补推失败/远端API仍aab73bf，新提交普通push与独立精确远端另报。真实配置/旧应用/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭。
