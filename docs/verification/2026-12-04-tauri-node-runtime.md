# SC-20261204-006 离线固定Node候选运行时

## 起点与来源

起点f84777c6943477c8c88477dcbbe5d791ec48f1fa，跟踪干净仅原.local/，已读AGENTS/PLAN/operatelog且无适用嵌套规则；只读远端精确相同不重推。核实上轮独立audit-full1201/1201、66240.694875ms，原004的1197通过/2失败和Rust ENOENT原因未解决记录保持，不重复既有安装或成功构建。

本次curl仅访问官方HTTPS https://nodejs.org/dist/v24.15.0/SHASUMS256.txt （/tmp/moss-r38-node-shasums.txt），不发送数据/凭据，不调用付费提供商。已缓存node-v24.15.0-darwin-arm64.tar.xz逐字节哈希与官方校验和相同：

- archive SHA256 af5cfaeafe603aaf7599f287fd9d100bb41f16794f49788fa59dd3f25546930f
- 固定bin/node SHA256 3200fbd9f7fd4410426dd541e10d1ab829d3472f270d743c7fabd1696c03fe32
- 完整LICENSE SHA256 4573185d56580da2b890ba34a85a409257640f1c5632eade4300137266194d18

这是官方HTTPS checksum来源核对，不是离线发布者PGP/产品Developer ID签名验证。版本锁定24.15.0不代表今后安全更新已解决；仅macOS ARM64，Intel/Windows尚未准备。

## 工具与边界

新增desktop/stage-node-runtime.mjs，必须显式--archive或--verify；运行时版本/平台/架构/归档/成员hash固化源码。先O_NOFOLLOW|O_NONBLOCK打开常规文件并按stat大小有界读取、检查增长/截短/hash，再创建私有0700新目录保存已验证字节快照，关闭输入路径替换窗口。只通过/usr/bin/tar -xOf读取固定bin/node和LICENSE到stdout，不展开路径树；命令空环境/10秒/输出上限，错误/信号/超时即失败。保存node0700、LICENSE0600及manifest0600，逐项验证固定成员hash；删除快照后，空环境执行固定Node版本/平台/架构与真实内存SQLite能力检查。退出码零不能覆盖信号/超时。

清单为offline-staged-only、installed=false、signedByProduct=false；--verify只做磁盘完整性不执行Node。失败只清理本工具拥有的新目录（清理错误可能留残留，保留原错误）。无下载、安装、签名、权限申请、配置读取或网络开启，无生产数据访问。文件读取有界不等于整体进程RSS硬上限；验证后执行有同账户路径改写窗口，私有目录不是恶意同账户防护，不能取代签名封装/启动时可信路径校验。Node完整LICENSE包括其第三方许可文本；没有宣称整个Tauri/Rust/前端产品许可聚合已完成。

发布sidecar仍返回bundled runtime not available，没有绕过release gate，也没有修改旧安装。此工具是实际候选归档的可重复准备步骤，不是最终app封装。

## 验证

- /tmp/moss-r38-related.log12/12、204.003792ms；有界读取后related2为12/12、191.170833ms；提取清单验证单元并增加篡改矩阵后related3为13/13、205.529875ms。覆盖固定字节/hash/边界/链接/目录/空文件、命令信号与超时、坏归档拒绝且CLI固定错误、清单身份及错误签名/安装声明、离线限制与release gate保留。
- /tmp/moss-r38-stage.log实际得到/private/tmp/moss-node-runtime-xETdGY，仅node、LICENSE、manifest.json。源缓存未改，未提交二进制或大归档。
- 用该目录的node执行desktop/check-sidecar.mjs，/tmp/moss-r38-runtime-rust.log真实子进程58/58、5.21s；不是重复旧Node验收，而是候选运行时变化的兼容检查。
- 同候选node执行desktop/check-sidecar-webview.mjs，复用既有成功调试产物，不重建；/tmp/moss-r38-runtime-webview.log两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS。不是release/物理输入/真实音频验收。
- /tmp/moss-r38-artifact-check.log在四份临时副本上分别破坏binary/license/manifest或改为symlink均拒绝，源verify前后一致；临时篡改副本清除，候选源保留。
- 完整回归另记。无原生源码变化，不重复Mac/T0/exit/安装。

## 未完成范围

T1未整体验收、完整新版未交付、未安装。接下来需要Node及产品签名封装、release可信路径/摘要接线、完整依赖许可、单消费者与旧配置加密历史迁移回滚；历史恢复/WAL/播放/ENOENT间歇问题和后台稳定功耗异常I/O退出残留；真实聊天唤醒连续ASR播报恢复监听、右Ctrl听写写入复制Esc焦点权限互斥；统一历史设置项目Codex原聊天交接微信默认Beam受限浏览器语音；参考动效托盘穿透多DPI/Spaces睡眠、付款页面手机实收焦点；macOS正式公证授权安装回滚和Windows构建打包真机。全部范围保留，真实数据配置权限/.local/不动，不恢复工作台导航。

## 最终结果

完整/tmp/moss-r38-full.log1208/1208通过、0失败/取消/跳过，62772.16175ms；相关含文档115/115、663.00375ms。最大行累计authenticate3090/complete10797ms、worker online142/receipt7108/exit7144ms，最终sqlite50012/1043ms、crypto250000/1357ms、yield901/2660ms；原Rust stale-success本次618.657458ms通过，不等于历史ENOENT或间歇超时已修复。

最终使用实际提交版本的--verify核对候选目录通过（/tmp/moss-r38-final-artifact.log）；本工具最后改动仅抽取清单校验函数并补测试，未重复提取或候选Node/WebView成功检查。成功进程快照/tmp/moss-r38-final-processes.txt未见本任务probe/编译器/Git远程残留，既有服务未动。
