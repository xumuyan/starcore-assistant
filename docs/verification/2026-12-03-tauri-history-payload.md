# SC-20261203-031 四行 Unicode 历史回执实测

## 起点

第29轮从9664293e29eeb359deb759241f7c8af6df2d42df继续，跟踪文件干净、仅原.local/，无嵌套适用规则。读取根规则/计划/日志及上轮独立回归原日志1161/1161、79736.082708ms。不重复上轮成功构建/安装/WebView。只读远端仍790fb2f551aa48a1c285351174e43faacc874559；确认后普通补推遇到Operation too slow（25秒），保留本地提交，不宣称线上更新。

## 实施与验证边界

沿依赖补齐原生消息IPC的大历史回执/转义边界，不增加产品功能或权限。固定原生自检的两种SIGKILL夹具从1行扩大到4行合法提交记录：原有首行、1000个中文字符、1001个补充Unicode字符、重复的标签形式/引号/反斜杠/换行/U+2028/U+2029/尖括号与&。每行独立随机IV与正确message/id AAD，未提交的30行垃圾从id5开始。原3秒夹具总预算、20秒原生/30秒runner/4秒DOM不变，七源文件≤2MiB约束不变。

新增assertRecoveryHistory逐行核对角色、次序、完整1000码点预览、截断提示和无元素子节点，禁止只查首行子串就通过。页面原layout ACK/原事件身份、排空/恢复前后ID/网络关闭检查保持。预览总JSON文本超过8000字节，但这不是协议最大包、所有大对象或任意插件兼容验收。

相关模块测试实际提取Rust固定脚本，真实子进程SIGKILL后恢复WAL及hot journal，解密4行完整原文/角色/id，确认1001码点原文不被预览截断、未提交垃圾不出现、恢复源字节不变。DOM模拟拒绝缺行、换序、错角色、文本变化、缺失截断提示与元素注入；模拟不是WKWebView实测。

实际结果：
- /tmp/moss-r29-related.log：6/6，452.141958ms（其中真实两种崩溃夹具恢复337.323583ms）。
- /tmp/moss-r29-rust.log：58/58，4.95s，真实子进程IPC分项通过。
- /tmp/moss-r29-build.log：变化构建49.34s通过。
- /tmp/moss-r29-webview.log：变化构建唯一一次普通检查，两轮start/service/ping/stop、四行逐项DOM校验、历史ACK/排空、T1_RECOVERY_SOURCE_UNCHANGED及PASS。没有重跑未变构建求PASS。
- /tmp/moss-r29-mac.log：非安装build:mac:check，RUST_HOST_READY/APP_BUILT通过。不替换现有沐言或探针。

## 源码说明纠正

重新读锁定Tauri2.12.5 src/ipc/protocol.rs:372–399，JSON走channel的条件明确排除macOS/iOS，raw分支也在macOS直接eval。因此上轮“大回执默认可能转fetch-channel”作为macOS解释不准确；macOS本来就选择eval，customProtocolIpcBlocked=true不构成该平台上新增的大回执修复。保留标志及原路径不作无关改动。本轮证明当前四行合成历史在真实eval→JS→React/layout/ACK链路通过，不声称触发了不存在的大小切换阈值或证实历史根因。

## 未完成

T1未整体验收、完整新版未交付、未安装。保留历史WebView停滞/27轮TIMEOUT/25轮resend与10秒认证预算失败/15秒外层取消；本轮不改worker，不声称性能修复。后续仍需长期后台功耗/稳定/异常I/O与取消/残留治理，旧配置加密历史迁移回滚、生产单消费者可信运行时，真实聊天/唤醒连续ASR播报恢复监听、右Ctrl插入复制回退Esc跨应用权限互斥、统一历史设置项目Codex原聊天交接/微信/默认Beam完成弹框/默认关闭受限浏览器语音，完整参考动效焦点穿透多屏DPI/Spaces睡眠性能、付款真实触发手机实收焦点、macOS签名公证授权安装回滚与Windows构建打包真机。不恢复移除面板，不操作真实数据/配置/权限或.local/。

## 最终回归

最终相关及文档98/98、1345.920709ms；完整回归1164/1164、72826.215625ms，0失败取消跳过（/tmp/moss-r29-docs2.log、full.log）。最大行累计authenticate4267/over-limit12298/corrupt-over-limit12528/complete12757ms，worker online119/receipt7971/exit8001ms；本次日志没有CPU/ELU样本，不猜测数值，不撤销历史10秒监督失败。首次文档97/98的日志字段失败已纠正并保留记录。
