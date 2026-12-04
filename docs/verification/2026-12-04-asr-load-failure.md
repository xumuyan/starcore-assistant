# SC-20261204-050 ASR初始化失败清理

北京时间2026-12-04 17:15:38 +08:00记录。第85轮起点7430eb8851b466d3b130a23a63b4eabb7713e0fc，跟踪干净/原.local/，规则PLAN日志/相关src/test/docs嵌套规则及进程已查。原84轮专项28/28、修订完整1424/1424、最终文档146/146各exit0已直接核实，不重跑。实时ls-remote精确7430eb8851b466d3b130a23a63b4eabb7713e0fc，不重复成功推送。用户六组审计、匹配错误/修正与登记拒绝为历史报告，无新goal_verdict工具调用。

## 缺陷与复现

原LocalASR.load在createSession前就将model写入实例；createSession异常会留下model引用，未即时调用dispose。backend读取异常更会留下完整path/session，下一次可能命中半成品缓存。直接调用真实LocalASR.load、仅用Node模块resolve hook替换transcribe-cpp，五种load/session/backend/cleanup/falsy失败，原5项1通过4失败、110.810583ms/exit1。模型load本身拒绝原已通过。falsy用throw undefined，不因错误值是假值就忽略失败。

修正：初始化持有局部model/session，createSession及backend获取成功后才发布三个实例字段；失败分别调用session.dispose和model.dispose，每个最多一次，即使前者抛错仍尝试后者；始终重新抛出原初始化错误。失败后实例字段保持null，下次load必须重新加载，不能返回缓存半成品。保持串行队列、旧缓存成功路径、样本边界、原外部dispose及旧对象释放失败行为，不添加重试/权限/网络/真实模型访问。

## 原生释放口径澄清

只读当前node_modules/transcribe-cpp/dist/index.js的createSession/dispose实现：sessionInit可以抛错，model.dispose会逐个dispose受管session并经deferFree将native modelFree排在模型锁后；内部原生释放有自己的延迟队列。因此SC049证明的是应用队列等待run Promise及对象发布顺序，不是证实原版本会在native计算中直接free造成崩溃。本批仅验证包装层调用清理，不把dispose返回等同底层native free已完成；不声明硬取消/内存零残留。依赖源码只读审查不是新原生库/模型/设备验收。

## 验证

五种失败均保持原错误身份（包括undefined），字段null，无缓存半成品；再次外部dispose不重复释放，第二次load真实进入合成工厂且可transcribe；清理session和model都抛错时仍保留原backend错误。module hook和全局合成槽finally撤销，不加载真实原生库、模型、麦克风或私人音频。

新初始化失败/既有生命周期/assistant/dictation/dictation-host专项86/86、725.700959ms/exit0。完整回归和文档后记。无原生/Tauri嵌入代码变化；LocalASR未被当前隔离sidecar导入，既有debug/WebView/Rust/mac成功复用，不重复无关构建。

## 全目标未完成

新壳audio/Codex仍关闭，release受限。T0–T4/B1–B8、历史74轮11失败1取消/76轮3超时、长期稳定保留断电、真实配置加密历史迁移备份回滚生产单消费者、SDK版权NOTICE/MPL完整许可及持久源码历史20全文422审查、最终来源签名公证更新信任、真实唤醒连续语音听写视觉桌面默认Beam受限浏览器原Codex微信付款手机/macOS正式安装Windows独立构建封装真机仍缺证据。T1未整体验收，完整新版未交付、未安装，release关闭。旧产品和真实配置/.local/未动。本修正不是新壳语音接线或真实模型验收。

### 第85轮实际结果

北京时间2026-12-04 17:18:12 +08:00记录。文档147/147、481.67525ms/exit0；完整默认并发npm test 1430/1430、64547.528333ms/exit0，无失败取消跳过。原五项四失败复现保留；本次绿不闭环历史74/76轮失败。无原生修改，不重复旧debug/WebView/Rust/mac成功。

原始证据/private/tmp/moss-r85-repro.log/exit、related.log/exit、docs.log/exit、full.log/exit。新提交普通push与精确远端另报。真实配置/生产应用/.local/未动；T1未整体验收，完整新版未交付、未安装，release关闭，完整范围未缩减。
