# SC-20261204-012 原生启动本地封印检查

## 起点与范围

起点ffc9b6d78d3e6f32dc4a37b8be3d8968c5cb967e，跟踪干净仅原.local/，已读规则/计划/日志，无适用嵌套规则；进程快照无本任务probe/编译器/Git远程残留。核实上轮audit1230/1230、110189.882541ms。本轮只读远端成功为ae4383e39d0997fb1207679eabd64a6a53971e41，明确010/011尚未上线；后续普通push包括这两个已验证祖先，不重复旧构建/GUI自检。

新增runtime_seal.rs，包内debug runtime固定Node/LICENSE/manifest校验后、返回可启动路径前，直接调用macOS Security的SecStaticCodeCreateWithPath / SecRequirementCreateWithString / SecStaticCodeCheckValidity。公开SDK SecStaticCode.h flags=(1<<0)|(1<<3)|(1<<4)，分别all architectures、nested code、strict；不跳过资源/主程序，无外部命令/成功缓存/回退。要求代码identifier及签名覆盖的Info.plist CFBundleIdentifier均为dev.starcore.moss.t0-probe，CFBundleExecutable为moss-desktop-probe。

CoreFoundation URL使用原始路径字节，固定requirement通过UTF-8字符串创建；每个Create返回值立即RAII拥有，失败/空句柄/非零status均拒绝，Drop释放所有非空对象，包括异常status伴随非空结果，不保留CF对象或路径数据。调用在既有阻塞worker内，自检也在创建root前验证。系统静态检查没有硬时限/取消能力，不把原DOM4秒或IPC3秒改长。

这只是**本地ad-hoc完整性**，不是Developer ID发布者信任、Gatekeeper或公证，不能阻止恶意同账户重新签同一身份或验证后交换；系统验证框架内部行为不是本项目网络隔离证明，未请求网络证书策略。release仍bundled runtime not available，显式开关默认关闭、settings授权不变，不改生产数据/权限/安装。

## 实际结果

- /tmp/moss-r44-rust.log：68/68、5.07s。三个新增实际Security API测试使用临时合成.app和/usr/bin/true副本；只对副本ad-hoc签名。覆盖未签名/完整封印、修改资源、增加资源、删除签名资源、签名后错误bundle id/主程序名、相对路径拒绝。并非仅字符串断言。
- /tmp/moss-r44-related.log首次失败：生成新增JS静态断言时正则中的括号未转义，SyntaxError，测试模块未执行；仅修正测试表达式，未改产品校验。/tmp/moss-r44-related2.log15/15、257.511958ms。
- /tmp/moss-r44-build.log：本次修改后的当前源码构建封装/private/tmp/moss-runtime-package-TLyM0V。build.json dirty=true/Git起点ffc9b6d，不是最终提交或完整供应链证明。没有重建上一轮成功包。
- /tmp/moss-r44-webview.log：删除MOSS_T1_NODE仅MOSS_T1_BUNDLED=1，实际新包两轮start/service/ping/stop及T1_RECOVERY_SOURCE_UNCHANGED / T1_WEBVIEW_CHECK PASS，status0无signal/error，原30秒守卫；运行前后成品hash及严格签名不变。
- /tmp/moss-r44-reject.log：新成品临时副本新增未封印资源、删除_CodeSignature、修改CFBundleIdentifier并用原code identifier重新签名，均实际主程序非零退出且stderr包含runtime bundle seal invalid，无T1_WEBVIEW_STEP。第三种先经codesign --verify --deep --strict通过，证明原生固定身份条件仍拒绝有效封印的错误身份。无新自检root，源hash不变，自有副本删除。
- /tmp/moss-r44-mac.log：build:mac:check APP_BUILT通过，仅dist未安装。
- 完整回归另记。

## 全部交付范围

T1未整体验收、完整新版未交付、未安装。启动时本地封印检查不等于正式release运行时/产品信任更新策略/签名公证/完整依赖许可；旧配置加密历史迁移回滚和生产单消费者、长期后台稳定功耗异常I/O退出崩溃残留历史ENOENT恢复/WAL/播放、真实聊天唤醒连续ASR播报恢复监听右Ctrl安全写入复制回退Esc焦点权限互斥、历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、真实付款页手机实收焦点、macOS正式授权安装回滚Windows构建打包真机验收全部保留。不恢复取消面板，不以新回归PASS抹去旧失败。

- 最终回归：完整/tmp/moss-r44-full.log1232/1232、0失败/取消/跳过、86857.256333ms；相关含文档123/123、503.412667ms。最大行authenticate2597/complete9694ms，worker online94/receipt6641/exit6646ms，sqlite50012/957ms、crypto250000/1439ms、yield889/2611ms，不推断历史间歇根因已修复。
