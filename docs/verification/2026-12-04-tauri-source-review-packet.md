# SC-20261204-034 离线源码审查包

北京时间2026-12-04 10:49:36 +08:00记录，第67轮起点94105462615f01db890c8594961cd4d222177a93；跟踪干净、仅原.local/不动，无相关残留；规则/PLAN/log已读，无嵌套规则。原独立156/156、1004.032542ms（/tmp/moss-r66-independent-current2.log）、完整1321/1321、79423.954959ms、exit0原日志核实，已成功构建/旧完整回归/下载不重复。

## 发布恢复

本轮普通HTTP/1.1 push已发布第66轮，737da0a..9410546、exit0（/tmp/moss-r67-push-existing.log/exit）；ls-remote精确94105462615f01db890c8594961cd4d222177a93（remote-existing.txt）。历史低速失败保留，不强推、不改全局设置；仓库发布不是应用部署或审查包发布。

## 新入口与边界

`node desktop/package-source-review.mjs --lock /absolute/Cargo.lock --inventory /absolute/inventory --archives /absolute/staged-archives`

只读既有全锁库存、sources.json、锁、文本及归档；输出新的0700临时目录/0600文件，内含原始Cargo.lock/inventory.json/sources.json、archives/、texts/、显式未批准README及review.json。原始清单字节保留，包manifest记录每个承载文件的长度/SHA256、缺全文名单及待审查计数，不覆写旧记录。不下载/提取/运行归档代码、不运行Cargo或构建、不安装、不写共享缓存、不读取.local/。

校验两个清单scope/acceptance/schema/complete:false及锁hash、锁内每个registry包与库存/归档唯一成员对应、name/version/source/checksum/精确归档路径/文本hash路径。原始许可表达式与来源字段原样保存，不自动选OR分支，也不重新判定法律充分性；review状态来自已核验格式的库存，而非工具自行裁定。

metadata≤16MiB、sources/lock≤4MiB、归档单份≤16MiB/总计≤128MiB、唯一文本≤1MiB/总计≤32MiB、每包≤110引用；复用lockedPackages的≤2000registry包限制。只读nofollow/nonblock/fstat/size+1，输入祖先拒链接；文本hash/bytes检查、重复文本冲突拒绝，归档立即核对锁checksum后复制。失败清理仅新目录；旧输出/输入保持。归档不解压，因而不把压缩字节匹配当作成员安全/可构建保证。

局限：没有原子快照、目录并发锁、硬I/O限时、同账号恶意替换隔离或全流程内存保证；输入JSON可能包含调用者提供的字段，本工具不承诺对任意第三方清单进行隐私净化，只使用本项目公共依赖库存。哈希不提供发布者真实性/产品签名或法律授权。包不包含产品全部源码/修改/工具链/SDK/全部平台最终链接说明，不证明收件人长期可访问，也不等于MPL或其他许可证义务已满足。

`acceptance:offline-source-review-packet-only`；`complete:false`、`published:false`、`distributionCleared:false`。现有20缺全文和422待审查保持，不能把review packet称为正式发行包或已合规源码要约。

## 验证

- 相关13/13、479.380208ms（/tmp/moss-r67-related.log），包含新5项：原字节/dedup/全文件hash/权限/不修改输入；缺全文不变；锁/成员/路径/来源/状态/重复文本冲突拒绝；坏归档/链接时只清理新目录、保留先前输出；链接祖先/超限文本/CLI缺参数拒绝。
- 真实CLI exit0（/tmp/moss-r67-packet.log/exit），输出/private/tmp/moss-source-review-GJSKLg。复用第66轮库存/private/tmp/moss-lock-licenses-8mrrbG及既有/private/tmp/moss-lock-sources-xeewn9归档，无下载、镜像挂载、提取或编译。
- 442归档/74811554压缩字节，765材料引用/240不同文本/20缺全文/422待审查；687文件（含review.json）、76367147总字节。Python独立核对精确文件集合、无链接/目录0700/文件0600、每份记录hash/长度、所有归档和文本与原件逐字相等；独立提取锁checksum核对442归档，三份原清单/锁相等（/tmp/moss-r67-artifact.json）。
- review.json SHA256：00c24c59251a90d039e410ce06ac21ca825f503bf7e01ffd46660b2970dd7e2f。
- 最终专项/文档/完整回归另记；无原生代码变更，复用已有native构建/包验收，不启动或安装新应用，无真机验收。

## 完整目标仍开放

20native全文、422项法律审查/SDK版权NOTICE/MPL持久源码分发、正式签名公证/最终构建来源/更新信任/release、历史恢复WAL/playback configured/ENOENT/ACK稳定性、迁移回滚/生产单消费者、真实唤醒ASR播报右Ctrl听写与B1–B8、Codex原聊天/微信/默认Beam/受限浏览器语音、视觉桌面矩阵/付款手机实收、macOS正式安装回滚和Windows构建封装真机仍缺验收。T1未整体验收，完整新版未交付、未安装，release关闭。

最终相关含文档143/143、1090.336083ms（/tmp/moss-r67-related2.log）；完整默认并发npm test未通过：1327总计、1326通过、0fail、1cancelled、110421.093542ms、exit1（/tmp/moss-r67-full.log/exit）。原最大行15秒期限触发test timed out after 15000ms，15058.690042ms；authenticate4228ms、worker receipt9722/exit9771ms、over-limit14325ms、corrupt-over-limit14665ms，无complete标记。worker实际退出但后续整项超时，不能误写supervisor未退出/未通过认证；与历史整项超时类别一致，根因未关闭。未改恢复代码、并发或期限，未重跑刷PASS。实际审查包/专项通过不替代完整回归；本批保留为未整体验收提交，非发布批准。动作后无相关cargo/rustc/probe/git-remote残留，未对无关进程或数据清理；git diff --check通过。
