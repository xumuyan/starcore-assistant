# SC-20261204-070 新壳服务关闭异常排空

## 起点及线上恢复

第105轮从6c2e9f397f738cb56eb2ee234ca6466bac55fe72开始，跟踪干净仅原.local/，未读取。复核104原始相关16/16、完整1541/1541、最终文档166/166（419.737541ms），未重跑未变成功检查。初始实时远端8f9b31c，普通补推8f9b31c..6c2e9f3退出0，独立查询精确6c2e9f397f738cb56eb2ee234ca6466bac55fe72/exit0；103/104此前失败保留，不将当时写成成功。

## 修复

service-adapter.close原来先同步service.cancel再登记closing；取消throw（包括throw undefined）跳过排空/DB关闭，重入可以建立第二个关闭任务。现先创建并发布稳定的Promise，再单次尝试cancel，捕获第一错误（独立布尔标记保留falsy），仍等待starting与pending实际settlement，清keys并尝试memory.close；最终phase=closed、释放service引用，若取消或清理失败则同一Promise拒绝，无重试。已有operation错误仍由其调用者接收，不覆盖关闭错误。

closed表示适配器已退休，不等于资源释放成功；清理抛错时不会自动重试不确定资源。取消失败不能证明底层工作停止；永不settle仍可能永久等待，没有添加内部超时或父端强杀策略。仅处理当前同步cancel契约，不保证未来异步cancel拒绝。startupAbort.abort尚在Promise预约之前，不宣称所有初始化重入路径已覆盖。

## 受控验证

真实AssistantService/临时加密SQLite；只替换取消、text/configure的门控与关闭故障。前六项旧实现6/6失败，165.444958ms/exit1（r105-repro.log/.exit），包括同步抛出与重入Promise身份不一致。修复相关38/38、602.561333ms/exit0（r105-related）；新增两项后关闭专项8/8、114.587167ms/exit0（r105-close-final）。覆盖undefined/Error取消×操作成功/拒绝、真实settlement前不关DB/不settle、关闭身份/单次取消、重入、第一错误优先、startup配置在途、DB关闭错误。3s测试上限未放宽，无重试/默认并发不变。

测试的DB异常是在实际close之后主动throw，不证明自然SQLite关闭失败或nativefree；门控是合成任务，不是真实供应商、有效ASR、设备权限或整壳业务验收。未读取真实配置/模型/音频、未安装。

## 构建与完整结果

修改进入T1嵌入bundle，已实际npm run build:desktop:check退出0，Rust编译5.23s，产物为本地debug moss-desktop-probe。未改Swift/Rust原生源，不重跑旧原生应用构建。WebView和完整npm test结果另记；构建不是安装或正式release。

## 全目标

完整T0–T4/B1–B8范围保留：桌面视觉焦点多屏/Spaces睡眠、生产单消费者/真实迁移备份回滚、真实语音唤醒连续对话声音字幕右Ctrl安全听写、历史设置/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机、长期可靠性总资源永久阻塞断电、许可持久源码来源签名公证更新信任、macOS安装与Windows独立构建封装真机。audio: false、codex: false及bundled runtime not available仍在源码中；T1未整体验收，完整新版未交付、未安装。 下一步仍需新壳真实音频/Codex业务接线、有效模型与设备/供应商验收、永久阻塞及总资源策略、历史97/74/76因果、迁移与发行依赖；不能以本次关闭修复取代完整目标。


## 第105轮最终实际结果

北京时间2026-12-04 21:32:59 +08:00读取完整结果。完整默认并发npm test 1550/1550，84741.096791ms/exit0，无失败取消跳过（/private/tmp/moss-r105-full.log/.exit）。相关38/38、602.561333ms/0；追加关闭专项8/8、114.587167ms/0；文档167/167、417.365708ms/0。原六项失败保留，仅一次完整回归，无放宽预算/重试/降并发。

变更后的Tauri debug构建exit0，5.23s；实际WKWebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS/exit0，r105-build/webview日志保留。它是受控WebView链路，不是物理点击、真实ASR/Codex/供应商业务验收。未改原生源码、未安装；旧构建不能代替本轮嵌入变更，故已重新构建验证。

关闭错误与启动/操作真实settlement等待的专项通过，完整T1及T0–T4/B1–B8仍未验收；audio: false、codex: false、bundled runtime not available未改变。旧103/104提交已补推并独立确认，当前新批次提交/普通push/最终文档及远端核对另报，不提前声称线上更新。没有goal_verdict调用或登记。
