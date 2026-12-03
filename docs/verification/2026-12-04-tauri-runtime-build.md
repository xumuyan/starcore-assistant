# SC-20261204-009 当前源码内嵌运行时构建

## 起点和实现

起点4d3c638b86e6cfd400b0d0328f479f1623832dd6；只读远端精确同HEAD，跟踪干净仅原.local/，已读规则/计划/日志，无适用嵌套规则。核实上轮audit完整1220/1220、61943.605042ms，不重复上轮封装或补推。

新增desktop/build-runtime-probe.mjs，显式--runtime；先验证候选，再固定仓库Tauri CLI build --debug --bundles app，复制实际构建bundle并在签名前核对当前target主程序hash。只封印新中间副本，再调用008封装工具，严格验证内嵌/外包，构建前后限定输入摘要必须一致。build.json记录原始buildBinarySha256、第一次封印preRuntimeBinarySha256、内嵌后binarySha256/bundleSha256；不把签名后的hash变化当作源变化。

buildInputStamp只枚举desktop、src、package.json、package-lock.json的Git已跟踪和非忽略未跟踪文件，包含路径/模式/内容，拒绝链接/缺失/非普通/单个>16MiB/总项>10000。无关.local/未枚举读取；测试放置不可读目标链接仍保持摘要。dirty只表示该输入范围，commit是构建起点而非最终提交证明。构建输入声明不包括node_modules/Cargo registry/系统工具链/外部环境，**不是可复现构建或供应链完整性证明**；隐式忽略输入/恶意同账户竞态/总字节/递归边界仍有限。

失败清理仅本任务中间目录和已返回的成品目录，原始错误保留，清理失败可能留残留；底层Tauri构建失败可能留下target产物，不作为已封装成品。不安装/授权/修改生产数据，不开放release。中间产物删除；上轮旧探针副本保留未重做。

## 实际检查

- /tmp/moss-r41-related.log：27/27通过、1474.669958ms。临时Git测试脏/新增/内容/模式变化，排除无关.local/与外部文件，缺失/链接/过大拒绝；检查签名前复制匹配、前后输入一致、来源字段和CLI失败关闭。
- /tmp/moss-r41-build.log：实际固定Tauri当前源码debug构建和封装成功，/private/tmp/moss-runtime-package-rH3h54。没有复用旧已安装探针；它们未改。
- 成品build.json：commit4d3c638、dirty=true，sourceSha256=e90997a0435b4c9648e35ab0b403f057ad11307147c4b3a322251b3a66cd75e0，buildBinarySha256=3a725facf0e1c02699febcbdba117216cbc32167ca10a889d06f2231b0419129，preRuntimeBinarySha256=32e339ff9ef6aa934e24023d0711fa9fbaeef0da10fb63d35c3ef79ae85339f0，binarySha256=19ee9b56b62bcd11bbca93fb2e1aed2c16b3f253a078347e4dd88d73363ff753，bundleSha256=4fdf2934921de442e86b17b8d637617e9b899ee7c8331633fb0cc1fcbb3dac99。
- /tmp/moss-r41-bundled-webview.log：直接启动新包中的主程序--sidecar-self-check，MOSS_T1_NODE显式指定其Contents/MacOS/node。原30秒/64KiB守卫、两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS，status0无signal/error；运行前后严格验证签名/hash，成品不变。是**包内主程序→WebView/Rust→包内Node的debug opt-in链路**，不是release自动定位、真实语音或物理输入验收。
- build.json中的launched=false记录封装出具时状态；随后本次隔离自检确实启动了成品主程序，不得把静态字段当作之后从未启动。它未安装，未启动生产服务。
- /tmp/moss-r41-after-webview.txt未见本任务probe/编译器/Git远程残留；未改原native源码，无需重复原Rust/Mac构建；本次Tauri打包与新包自检是新增组合验收。
- 完整回归另记。

## 范围未缩小

T1未整体验收、完整新版未交付、未安装。release仍bundled runtime not available，当前debug构建不等于最终release/产品Developer ID公证/完整许可；还需可信内置路径选择与启动时验证。旧配置加密历史迁移回滚/生产单消费者、后台稳定功耗异常I/O退出残留及历史ENOENT恢复/WAL/播放、真实聊天唤醒连续ASR播报恢复监听/右Ctrl听写写入复制Esc焦点权限互斥、历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页面手机实收焦点、macOS正式授权安装回滚Windows构建打包真机全部范围保留。不恢复取消面板，真实配置/数据/权限/.local/不动。

## 最终结果

完整/tmp/moss-r41-full.log1225/1225通过、0失败/取消/跳过，65097.29025ms；相关含文档132/132、1744.277375ms。最大行累计authenticate2700/complete11030ms、worker online102/receipt7663/exit7690ms，最终sqlite50012/1117ms、crypto250000/1473ms、yield922/2795ms；不是历史间歇根因修复证据。

成功进程快照/tmp/moss-r41-final-processes.txt未见本任务probe/编译器/Git远程残留，既有服务未动。一次变化批次完整回归；未重复成功构建/封装/自检，未安装。
