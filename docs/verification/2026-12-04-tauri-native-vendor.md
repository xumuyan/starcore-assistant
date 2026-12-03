# SC-20261204-019 Cargo隔离目录源准备

2026-12-04 05:58:11 +08:00。起点014cf46be77d7e141521adbfa20040f8cb23c08b，跟踪干净仅.local/；根规则/PLAN/operatelog/上轮audit已读，无嵌套规则或任务进程。既有镜像未挂载；远端只读查询20秒ETIMEDOUT，无push副作用。上轮audit1264/1264、93433.455458ms及124/124、2106.037916ms为历史证据，不重复旧构建/GUI/安装/归档还原。

## 实现

新增desktop/prepare-native-vendor.py，显式--staged/--sources/--parent。调用既有严格compare_sources核对整个输入树后，只写全新moss-native-vendor-*私有目录；逐文件复制源字节、拒绝源码内预存.cargo-checksum.json、保留普通成员集合，识别并省略已有合法.cargo-ok标记。复制后再次按原归档比较每个包，才写Cargo目录源.cargo-checksum.json，包含所有文件SHA256与归档package SHA256。最后再次比较原输入树。旧树和归档不写入，不把元数据混入旧树。

输出vendor/、cargo-source.toml、vendor.json；配置只写新目录，固定crates-io replace-with=moss-isolated与offline=true，目录路径正确转义并拒绝控制字符。所有目录0700/文件0600，O_EXCL|O_NOFOLLOW创建，失败清理本次owned目录，不删除已有目录；清理异常仍可能残留。无网络、构建、挂载、源码执行或生产配置修改。工具接受的manifest/package hash仍是输入，未独立读锁或验证发布者；本轮实际产物另外逐一对照项目锁文件。复用比较器限量/路径/普通文件约束；没有原子快照、硬I/O期限、系统内存上限、祖先或恶意同账户竞态隔离。文件不恢复可执行位，实际构建脚本权限需要另验。报告complete:false/published:false/built:false，acceptance=cargo-directory-source-preparation-only，明确目标平台过滤集合可能遗漏Cargo解析所需包。

## 检查与实际结果

- /tmp/moss-r51-related.log：初次4/4、1438.204667ms（Python新5项），原比较与工具专项通过。
- /tmp/moss-r51-related2.log：增加真实Cargo消费验收后4/4、2087.754916ms（新Python6项），合成sample@1.0.0及consumer项目、新空CARGO_HOME、固定锁package hash、隔离目录源、cargo check --locked --offline实际通过；改变副本src/lib.rs并使用全新target目录后Cargo拒绝checksum，原源字节保持。合成编译证明目录源接线，不是产品编译验收；工具本身不运行Cargo。其他测试覆盖权限、字节与全部文件hash、原树无修改、输入漂移、保留旧输出、失败清理、保留字拒绝、链接拒绝、Cargo标记省略、带引号/反斜杠路径转义。
- /tmp/moss-r51-attach.log：显式挂载既有/private/tmp/moss-source-volume-km4le61b/sources.sparseimage，未重新创建镜像或还原源码。使用既有moss-source-tree-n47bmz38/sources。
- /tmp/moss-r51-vendor.log：生成新/private/tmp/moss-source-volume-km4le61b/mount/moss-native-vendor-pklpl_4i。244包9854源文件104835507字节与原归档匹配，另增加244份Cargo校验文件。生成配置未写入工作区或CARGO_HOME。
- /tmp/moss-r51-artifact.json及vendor-report.json：逐包对照当前Cargo.lock package checksum、每个输出文件hash、确切文件集合、模式及报告config/checksum hash通过；大小写两个README独立inode。Cargo.lock SHA256 d6356decfc2d9628c484b6ea94a2f9b82ca2159f23730348e9fc51fb70f67fcd，输入清单SHA256 9f75cb585e0a3bd4524625b219aac98bb91839061d229a951dbc9a309f13bde5，vendor报告SHA256 debef355727dd014726f7c3c65ba3a17cfc3db79dda85473ead8bb81f501b32d。
- **产品解析失败保留**：/tmp/moss-r51-resolve.err，cargo metadata --locked --offline --filter-platform aarch64-apple-darwin --config <新目录>/cargo-source.toml返回101：no matching package named objc2-ui-kit。tauri2.12.5声明该包用于非macOS Apple目标，但Cargo解析仍需要它。未删目标依赖、未改锁、未回退共享源码来声称隔离构建成功。
- **全平台解析失败保留**：/tmp/moss-r51-all-metadata.err，不加filter-platform的原配置cargo metadata --locked --offline返回101：failed to download bit-set v0.11.1 / attempting to make an HTTP request, but --offline was specified。实际没有联网下载。当前lock共443条（442注册表包），缓存缺20归档：bit-set0.11.1、bit-vec0.10.2、cssparser0.38.0、dom_query0.29.0、html5ever0.40.1、jiff-static0.2.43、markup5ever0.40.0、phf/phf_codegen/phf_generator/phf_macros/phf_shared0.14.0、rustix1.1.6、selectors0.41.0、servo_arc0.5.0、string_cache0.11.0、string_cache_codegen0.11.2、toml_edit0.25.19+spec-1.1.0、web_atoms0.3.0、xkeysym0.2.1。现有244包材料不是完整解析集合；未收集部分不冒充审查通过。
- /tmp/moss-r51-detach.log：任务卷正常卸载disk5 ejected。镜像保留包含原树和新的vendor副本，未挂载状态下原路径不可直接访问；需后续显式挂载才可继续。旧源码树通过工具前后检查，未改共享缓存，未重复成功归档生成/源码还原/应用构建/GUI/安装。

## 后续与完整目标

先补全锁定解析依赖的归档/版本/hash/许可与源码材料，再生成完整目录源并离线解析，确认Cargo所有实际源路径和校验覆盖、可执行位策略、干净构建及产物对应。现有244包许可盘点的范围保持不变，扩展解析集合必须另记新增包，不把metadata通过等同于最终链接图或源码分发。不得只打开release守卫。

11个objc2全文缺项、Apple SDK及整个npm/Node/Rust/系统许可、MPL源码通知修改与最终分发、发布者信任更新签名公证release、旧配置加密历史迁移回滚生产单消费者、长期稳定功耗异常I/O退出及历史恢复/WAL/播放/ENOENT、真实聊天唤醒连续ASR播报恢复监听右Ctrl写入复制Esc权限焦点剪贴板互斥、B1–B8参考动效历史设置项目Codex默认Beam原交接微信受限浏览器语音、托盘穿透多DPI/Spaces睡眠、付款页手机实收、macOS授权正式安装回滚Windows构建打包真机验收仍有未完成项。release关闭，T1未整体验收、完整新版未交付、未安装。本轮无Rust/application运行代码改动，不重复原生/Mac构建和GUI自检；产品使用该目录源构建尚未验收。

- 最终验证：/tmp/moss-r51-full.log完整1267/1267通过、0失败/取消/跳过、88381.949541ms，exit0；/tmp/moss-r51-docs.log专项含文档127/127通过、3312.427375ms。产品目录源解析101仍未通过，不据回归通过声称构建或完整交付验收，不重复旧原生构建GUI安装。
