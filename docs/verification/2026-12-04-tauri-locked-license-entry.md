# SC-20261204-033 全锁许可库存离线入口

北京时间2026-12-04 10:39:51 +08:00记录，第66轮起点737da0a85bb36c3c7ad02fa9f70faa7b7fc717fe。规则/PLAN/操作日志已读，无嵌套规则，跟踪文件干净/仅原.local/不动，无相关git/cargo/rustc/probe/hdiutil进程。复核/tmp/moss-r65-independent-audit.log 135/135、3211.277541ms，independent-package.log 10/10、189.14925ms，完整1316/1316、85749.705542ms、exit0。已有构建/完整回归/包验收不重跑。

## 线上恢复

既有三提交普通git -c http.version=HTTP/1.1 push成功，exit0（/tmp/moss-r66-push-existing.log/exit），e5bff7b..737da0a。随后ls-remote精确匹配737da0a85bb36c3c7ad02fa9f70faa7b7fc717fe（/tmp/moss-r66-remote-existing.txt）。只使用本次命令协议选项，未改全局Git配置；未强推。第63–65轮已发布到仓库，不是应用安装或上线部署。历史低速失败保留，不声称协议选项已证明网络根因。

## 变更与限制

原CLI仅收macOS平台图，442包全锁库存长期依赖临时脚本。本批新增desktop/audit-locked-licenses.mjs，要求显式绝对metadata/lock/sources/supplements参数；导出原writeCollection供共用，不改旧CLI默认行为。读取已有离线元数据与源码，既不运行Cargo，也不下载/提取/编译/安装/写共享缓存。

收集前验证metadata.version=1、packages/nodes/lock完整数量≤2000、唯一name/version/id、唯一workspace root及registry来源/校验和形状、节点/依赖引用完整。少平台子集、多包、不同版本、重复节点、额外工作区、git来源拒绝。此检查只验证提供的图与锁成员一致，不重新求解依赖、不验证Cargo依赖边与锁全部边、不重新检查归档SHA和本地源码，也不证明最终链接/实际出货成员。metadata输入SHA随库存记录，不导出绝对路径。

metadata≤16MiB/lock≤4MiB、nofollow/nonblock/普通非空文件、size+1及UTF8严格读取；元数据及锁路径逐级拒链接祖先。source/supplement目录最终组件拒链接，沿用原collector成员限制；其祖先不是安全隔离边界。原collector≤32MiB文本/每份≤1MiB/深度20/每包20000条目/100材料等保持。路径检查非原子快照/无硬文件I/O限时/不防同账号恶意替换。收集通过后才创建新0700私有库存、0600文本及manifest；不覆盖旧库存。失败清理仅新拥有目录，底层文件系统错误仍可能留残留。

库存target=all-lock-resolve-platforms，scope仍cargo-resolve-including-build-dependencies-not-link-map；lockMembershipVerified:true仅成员核验。archiveIntegrityVerified:false、sourceSnapshotImmutable:false、complete:false及inventory-only-not-distribution-clearance保持。许可证alternatives/原字节/声明与全文分别记录、missing与review-required不改。

## 实际验证

- 专项首次27/27、643.624209ms（/tmp/moss-r66-related.log）；覆盖完整成员/子集/重复/版本来源/root/node/损坏checksum/排序、原字节/权限/输入不变/缺全文/链接/坏UTF8/无参数CLI。补充祖先链接拒绝测试后再执行最终相关检查。
- 两个winapi0.4.0既有归档只读检查：Cargo.toml.orig有MIT/Apache-2.0声明，但未附许可全文或VCS信息。未使用猜测上游版本替代授权，缺项不减少。
- 复用/private/tmp/moss-lock-volume-7kstt5ho/sources.sparseimage只读挂载，复用第54轮443包metadata，不重复解析/编译/下载。首次CLI给/tmp/moss-r54-metadata.json，因/tmp→private/tmp链接拒绝，exit1/LOCKED_LICENSE_INVENTORY_FAILED（inventory.log/exit），此前无输出目录创建；核实链接后给真实/private/tmp路径，不放宽断言，exit0（inventory2.log/exit）。
- 新库存/private/tmp/moss-lock-licenses-8mrrbG：442包/765材料引用/240不同文本/20缺全文/complete:false。Python独立检查所有dependencies与原库存深度相等、逐份长度/hash/0600匹配；/tmp/moss-r66-artifact.json。
- inventory SHA256：2200f05520e4c03f4dd2c5b41d59022af66214abda46726db00945c1009167a7。
- metadata SHA256：6715f8df51b7eb9bfccd9d44267ddcb4cab9ccbda8a49fb4818832fe421a3cf0。
- 根据实际attach输出确认本次设备/dev/disk5，正常detach成功（/tmp/moss-r66-attach.log、detach.log）；未操作无关微信开发工具镜像。
- 最终相关/文档/完整回归另记。未改原生代码，复用第64轮native构建/包验收；本轮无新构建、启动或安装，无真机验收。

## 完整目标仍未完成

20native全文、422项待审查、SDK版权/NOTICE/MPL持久源码分发、正式签名公证/最终构建来源/更新信任/release、历史恢复/WAL/playback configured/ENOENT/ACK稳定性、迁移回滚/生产单消费者、真实唤醒ASR播报右Ctrl听写与B1–B8、Codex原聊天/微信/默认Beam/受限浏览器语音、视觉桌面矩阵/付款手机实收、macOS正式安装回滚与Windows构建封装真机仍未完成。T1未整体验收，完整新版未交付、未安装，release继续关闭。库存可重复生成不等于许可批准或收件人源码分发。

最终相关含文档156/156、929.018833ms（/tmp/moss-r66-related2.log）；完整默认并发npm test 1321/1321、79423.954959ms、exit0，零失败/取消/跳过（/tmp/moss-r66-full.log/exit），git diff --check通过。最大行9945.783875ms、worker receipt6291/exit6384ms，全部250000加密调用；这是当次观察，不关闭历史稳定性故障。无native改动，不重复原生构建/应用安装或真机验收。
