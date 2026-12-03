# SC-20261204-013 离线原生依赖许可盘点

## 起点及边界

起点987c537a8a991437c8da1ddca8c2f0d37eae54e5，本地/远端只读核对一致，无需重推旧提交；跟踪干净仅原.local/，规则/计划/日志已读无适用嵌套规则，本任务无probe/编译器/Git远程残留。上轮audit完整1232/1232、97403.498042ms记录已核实；未重复旧构建、GUI自检或安装。

新增desktop/audit-native-licenses.mjs --offline，固定desktop Cargo.toml，cargo metadata --locked --offline --filter-platform aarch64-apple-darwin，无下载、包脚本执行或修改锁文件。收集resolve图全部注册表crate（包含build依赖，不是最终链接图）；校验根项目、重复/悬空依赖、固定注册表及缓存内路径。只枚举对应crate内许可命名文件/目录及显式license_file，不导出源码/绝对缓存路径/私人工作区；目录无链接/特殊文件，深度20、条目20000、每包许可100、单文件1MiB、总32MiB、元数据16MiB/60秒边界。

O_NOFOLLOW/O_NONBLOCK打开描述符，普通非空/长度/增长检查、严格UTF-8，原始字节不改换行；内容寻址去重、SHA256、版本/许可证表达式/相对成员路径/锁文件摘要可复核。输出新建私有目录0700、文本和inventory.json0600，wx拒绝覆盖；失败仅清理拥有的输出。目录祖先及同账户检查后替换仍不在保证内；目录读取和系统I/O没有硬总时限，输出存在本地临时目录不等于随产品分发。

**本地缓存文本未获注册表认证**：本环境无.cargo-checksum.json，不将文本hash当作crate下载认证。metadata license表达式与本地文件均是盘点输入，不自动SPDX解析/选许可或证明条款履行；可能包含测试/构建依赖或未捕获的源码内声明，范围不是完整产品SBOM。Node完整LICENSE、前端npm、Rust host/系统库、MPL源码义务和Unicode/NOTICE/版权审查、所有缺失项仍需处理。inventory complete:false、acceptance:inventory-only-not-distribution-clearance；即使有文本也标text-collected-review-required。

## 真实执行和失败保留

- /tmp/moss-r45-inventory.log 首次失败：工具进程HOME为空导致错误/.cargo路径；diagnostic.log记录ENOENT，未创建输出。改为要求绝对CARGO_HOME或非空HOME，当前进程使用已有/Users/xuguopeng/.cargo，不更改全局配置。
- /tmp/moss-r45-inventory2.log 第二次失败：现有源缓存无.cargo-checksum.json，diagnostic2.log记录ENOENT，未创建输出。改成如实盘点本地文件hash，明确不声称注册表真实性，不下载/篡改缓存补文件。
- /tmp/moss-r45-inventory3.log 初始成功RDIQqd，后续识别策略加入复数LICENSES/NOTICES/COPYRIGHTS，变化后新产物/private/tmp/moss-native-licenses-YZIFAE，日志/tmp/moss-r45-inventory4.log。旧证据保留，不将重复输出冒充新功能。
- /tmp/moss-r45-related.log：首次4通过/1失败，测试夹具创建licenses与LICENSES在大小写不敏感卷冲突EEXIST。修正夹具并覆盖复数目录；/tmp/moss-r45-related2.log5/5、117.550667ms。涵盖真实边界/UTF8/links/路径逃逸/缺失许可/图引用/非注册表/缓存外路径/逐字节保留及确定性。
- /tmp/moss-r45-artifact.log：244依赖、419许可成员、168去重文本，所有文本hash/字节数/0600和目录0700核对通过；Cargo.lock SHA256 d6356decfc2d9628c484b6ea94a2f9b82ca2159f23730348e9fc51fb70f67fcd。14项缺文本，complete:false。
- 缺失项：alloc-stdlib@0.3.0、block2@0.6.2、dispatch2@0.3.1、objc2@0.6.5、objc2-app-kit@0.3.2、objc2-core-foundation@0.3.2、objc2-core-graphics@0.3.2、objc2-encode@4.1.0、objc2-exception-helper@0.1.1、objc2-io-surface@0.3.2、objc2-quartz-core@0.3.2、objc2-web-kit@0.3.2、selectors@0.38.0、tauri-plugin@2.7.2。缺项不是无许可或禁止使用的结论，需从对应版本上游确认。
- 完整回归另记。本批未改Rust/应用运行路径，未重复原生构建、GUI或安装；本批实际验收是离线盘点产物，非正式发行许可验收。

## 全目标继续保留

T1未整体验收、完整新版未交付、未安装。release关闭；正式运行时发布者信任更新签名公证完整依赖许可、旧配置加密历史迁移回滚生产单消费者长期功耗异常I/O退出残留历史恢复/WAL/播放/ENOENT、真实聊天唤醒连续ASR播报恢复监听右Ctrl写入复制Esc权限焦点互斥、历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页手机实收焦点、macOS正式授权安装回滚及Windows构建打包真机验收全部不缩减。不恢复取消面板，不以本批回归抹去历史失败。

- 最终回归：完整/tmp/moss-r45-full.log1238/1238通过、0失败/取消/跳过、84917.406709ms；相关含文档114/114、453.882084ms。最大行authenticate2248/complete9956ms，worker online229/receipt7195/exit7234ms，sqlite50012/975ms、crypto250000/1447ms、yield894/2876ms；不推断历史间歇根因修复。
