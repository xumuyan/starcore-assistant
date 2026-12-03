# SC-20261204-008 只复制的内嵌运行时封装

## 起点

本地与只读远端均971ee9801d7ec19ad30dfb14fbbe5b8159a7b198，006/007已上线，不重推；跟踪干净仅原.local/，已读规则/计划/日志无嵌套规则。核实上轮独立1214/1214、63042.491083ms，不重复成功准备或构建。

## 实现

desktop/package-runtime-probe.mjs显式--probe与--runtime，只接受macOS ARM64及隔离探针身份。源应用树拒绝任何子项符号链接/特殊文件，最多10000项；现有node或node-runtime槽位（含悬空链接）拒绝覆盖。复制前核对源整包严格签名、Node候选固定hash/清单与Node签名；用ditto复制到新的临时目录，比较复制树和源摘要，再把固定字节写入Contents/MacOS/node及Contents/Resources/node-runtime/{LICENSE,manifest.json}。不重新签Node，保留官方签名字节和固定hash；只对新副本做外层ad-hoc签名。主程序签名前必须等于源字节，签名后再次严格核对Node/整包签名与hash，源树必须未变。

packaging.json记录sourceBundleSha256/sourceBinarySha256与成品binarySha256/bundleSha256及固定运行时信息；明确supplied-probe-not-current-build-proof、copy-and-ad-hoc-seal-only、installed/launched/notarized/releaseRuntimeEnabled=false。不下载、不安装、不启动GUI、不触碰旧数据。输入祖先路径/恶意同账户竞态、整树总字节和递归深度不是完整隔离边界；输出仅本地封装练习。失败仅清理本任务新目录，清理错误仍可能留残留。

## 实际失败与修正

第一次实际封装/tmp/moss-r40-package.log失败；检查源树/空槽/候选分别通过、临时前缀无残留后，诊断调用/tmp/moss-r40-package-diagnostic.log报probe source changed。原实现把签名后主可执行文件与签名前hash比较，外层签名可更新主程序签名，因此位置不正确。修正为签名前比较、签名后记录新hash并严格verify，源树不变断言保留；不是跳过签名或固定Node校验。两个失败保留，没把失败当作完成。

## 验证

- 初始相关23/23、303.563583ms；修正后23/23、333.172959ms。测试覆盖全树链接、槽位所有类型、固定二进制拒绝、显式CLI、签名前后校验顺序/源摘要/身份/关闭声明。
- 使用已安装但未启动的/Applications/MOSS T0 Probe.app作为只读源及已有/private/tmp/moss-node-runtime-xETdGY。源是旧探针，不代表当前提交构建；未更换其二进制/配置/安装位置。
- /tmp/moss-r40-package2.log生成/private/tmp/moss-runtime-package-9SS1PS/MOSS T0 Probe.app。仅封装新副本，不运行其中主程序，也未声称旧主程序会选择内嵌Node。
- /tmp/moss-r40-artifact.log核对源与成品树hash、主程序签名前后摘要、内嵌Node固定hash/严格签名/外包严格签名；直接执行内嵌node空环境内存SQLite及24.15.0/darwin/arm64核对通过。
- 临时成品副本破坏LICENSE被hash拒绝，恢复后通过；添加未封资源被整包签名拒绝，副本清理。源和正式候选成品hash均不变。
- 完整回归另记。无原生源码/侧车代码变更，不重复原Rust/WebView/Mac构建/安装；新包未做GUI/物理输入验收。

## 未完成

发布仍bundled runtime not available；还需当前源码最终构建、可信内置运行时选择/启动时检查、产品Developer ID签名公证与完整许可。重新签Node会改变固定hash，需要显式新策略，不能用当前官方字节hash冒充产品签名证明。

T1未整体验收、完整新版未交付、未安装。旧数据迁移回滚/生产单消费者、后台长期稳定功耗异常I/O退出残留及历史ENOENT恢复/WAL/播放间歇、真实聊天唤醒连续ASR播报恢复监听/右Ctrl听写写入复制Esc焦点权限互斥、统一历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页面手机实收焦点/macOS授权安装回滚Windows构建打包真机全部范围保持；不恢复取消面板，真实数据权限配置/.local/不动。

## 最终结果

完整/tmp/moss-r40-full.log1220/1220通过、0失败/取消/跳过，63414.532625ms；相关含文档127/127、571.079542ms。最大行累计authenticate3438/complete11239ms、worker online129/receipt7254/exit7266ms，最终sqlite50012/1118ms、crypto250000/1511ms、yield904/2701ms；不代表历史间歇根因修复。

成功进程快照/tmp/moss-r40-final-processes.txt未见本任务probe/编译器/Git远程残留，既有服务未动。只运行变化批次一次完整回归；成品未安装/GUI启动，未重新准备Node或构建应用。
