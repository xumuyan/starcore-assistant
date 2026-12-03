# SC-20261204-018 隔离源码树还原

2026-12-04 05:37:00 +08:00。起点154c80c09a92072ca953e7a61ac72ac4843ce04c，跟踪干净仅.local/；根AGENTS/PLAN/operatelog及49轮audit已读，无嵌套规则或任务进程。本地远端精确一致，不重复旧push。上轮audit1261/1261、98965.048708ms及115/115、2061.82125ms为历史证据，不重跑旧构建GUI安装/归档生成。

## 实现与范围

新增desktop/materialize-native-sources.py，显式--staged/--parent，只将原始公共依赖归档写入全新私有目录，不改共享Cargo缓存、不启动构建/源码脚本/服务、不联网、不安装。复用17轮read_regular/member以及严格compare_sources，写完必须原字节和成员集合通过，不增加碰撞豁免或大小写折叠。

先检查manifest格式/目标/状态/固定source/包身份及路径/重复包，再为每包校验hash与长度；hash由输入manifest提供，并非独立lock验证/发布者认证。gzip先限制64MiB解压量含元数据，tar只允许普通文件、包前缀、无空/./../反斜杠/深度>20路径，拒绝链接/sparse/重复/.cargo-ok及文件父路径冲突。每包最多20000成员/每成员16MiB/压缩归档16MiB，压缩总128MiB、文件总512MiB、最多2000包。校验成员后以O_EXCL|O_NOFOLLOW写新0600文件，目录0700；碰撞拒绝不覆盖。失败只清理自己新目录（清理失败仍可能留残余），不删除父目录既有内容。

报告comparison.json绑定输入manifest摘要，状态complete:false/published:false/built:false/installed:false，acceptance=isolated-source-tree-only-not-build-or-distribution-clearance。源码所有文件0600，不恢复归档可执行位/时间/owner/xattr，因此不是Cargo vendor目录或已验收构建树。没有原子快照/硬I/O截止/RSS上限/祖先替换防护，也不抵御同账户写入竞态。源码树不证明最终构建使用它、不等于链接图或收件人源码分发。磁盘镜像操作是本轮实际准备，不集成进工具；工具本身不会挂载卷。

## 实际验收

- /tmp/moss-r50-dependency.log：cargo tree --locked --offline --target aarch64-apple-darwin -i static_vcruntime确认它经tauri-build进入当前构建依赖，不能删除清单成员绕过碰撞。
- /tmp/moss-r50-volume.log：首次hdiutil create使用APFSX返回1/无效自变量；随后检查新目录仅空mount，无镜像且未挂载任务卷。系统帮助列出Case-sensitive APFS；改用此名成功创建512MiB稀疏镜像，明确-nobrowse/-noautoopen挂载新私有路径，Case/case不同inode写读探针通过后移除探针。/tmp/moss-r50-volume2.log。系统提示旧hdiutil命令弃用，未忽略错误码。未操作既存其他镜像。
- /tmp/moss-r50-related.log：4/4 Node专项通过，1891.208ms；内部Python原比较7项、新还原6项，包含真实gzip/tar/字节/空文件/权限、保留旧输出、校验失败只清理新目录、越界/重复/链接/文件父路径冲突、超限、大小写碰撞保留或拒绝、输入链接/manifest越界；原比较器不变。
- /tmp/moss-r50-materialize.log：实际输出/private/tmp/moss-source-volume-km4le61b/mount/moss-source-tree-n47bmz38；旧/private/tmp/moss-native-sources-yvXrIe归档不重生成、不改写。
- /tmp/moss-r50-artifact.json、/tmp/moss-r50-comparison.json：244包9854文件104835507字节全部逐文件匹配。static_vcruntime的README.md与Readme.md两个独立inode且内容相同；全部源码文件0600/目录0700、无链接、报告0600。输入清单hash9f75cb585e0a3bd4524625b219aac98bb91839061d229a951dbc9a309f13bde5，与上轮audit已记录hash一致；报告hash f2851ffac4fbbd6615441d647af669026d2bf8d0641d7a93fa647fad6fed461f。
- /tmp/moss-r50-detach.log：正常卸载任务mount成功，disk5 ejected；镜像保留/private/tmp/moss-source-volume-km4le61b/sources.sparseimage并设0600，父目录0700。还原树在卸载镜像内，原mount路径此时不能直接访问树；后续使用须重新显式挂载，不重复创建/还原。未用该树构建。

实际结论：隔离源码树字节及独立文件名保留通过；旧共享缓存243包匹配/1包碰撞失败仍是有效历史结论。下一步需建立源码树到实际构建的受控依赖配置/可执行位策略/锁定与输入证明，完成最终构建对应及分发；本次不能把该阶段勾选完成。

## 完整目标保留

11个objc2全文缺项与Apple SDK/整个npm Node Rust系统许可、MPL源码通知修改与最终分发、发布者信任更新签名公证release、旧配置加密历史迁移回滚生产单消费者、长期稳定功耗异常I/O退出及历史恢复/WAL/播放/ENOENT、真实聊天唤醒连续ASR播报恢复监听右Ctrl写入复制Esc权限焦点剪贴板互斥、B1–B8参考动效历史设置项目Codex默认Beam原交接微信受限浏览器语音、托盘穿透多DPI/Spaces睡眠、付款页手机实收、macOS授权正式安装回滚Windows构建打包真机验收均有未完成项。release关闭，T1未整体验收、完整新版未交付、未安装。本轮无原生运行代码改动，不重复原生构建/GUI/安装。

- 最终验证：/tmp/moss-r50-full.log完整1264/1264通过、0失败/取消/跳过、92973.418292ms，exit0；/tmp/moss-r50-docs.log专项含文档124/124通过、2198.58625ms。实际隔离还原通过不代表历史间歇故障修复、最终构建或完整交付；未重复原生构建GUI安装。
