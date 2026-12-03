# SC-20261204-022 完整锁集合流式目录源

北京时间2026-12-04 07:10:00 +08:00，起点36d48a1be40d18ab8411ca89afb1e18f5e99e343。读取根AGENTS/PLAN/operatelog及第53轮独立审计；无嵌套规则，跟踪干净仅.local/，未发现cargo/rustc/探针/挂载工具残留，旧镜像未挂载。初次远端只读查询20秒ETIMEDOUT。第53轮独立155/155、完整1276/1276、92448.686583ms、worker exit6107ms属于既有审计证据；其原生检查30秒工具中断、无结果不改写为通过，旧恢复deadline根因仍未确证。本轮未重复下载、旧构建或WebView成功操作。

## 实现及边界

新增desktop/materialize-locked-vendor.py，显式--staged/--parent/--lock，限定scope=cargo-lock-registry-packages-not-resolve-or-link-map及锁摘要/完整注册表成员集合。解析受限生成格式version4锁，拒绝含转义/重复字段、不支持source或section的输入；不作为通用TOML解析器。归档仍单包16MiB/总128MiB，SHA256和长度匹配才处理。新完整锁流程以64KiB块读取gzip/固定512字节tar头，普通文件最大16MiB，每包20000成员、路径20层；完整解压流（包括头/填充/扩展名）限192MiB/包、1GiB总，写入前要求可用空间至少1GiB+128MiB。此为独立新流程，旧244包工具64MiB/512MiB限额不变。

不把全包解压进内存，不调用extract/extractall。GNU长名仅支持././@LongLink、2..4096字节、单一末尾NUL/严格UTF8/零填充、下一普通成员一次消费，拒绝连续或悬空长名；PAX/链接/特殊/sparse拒绝。路径穿越/控制字符/重复/保留Cargo元数据/文件父级冲突均失败；O_EXCL/O_NOFOLLOW拒绝覆盖及大小写/规范化碰撞。完整读取gzip CRC/trailer，tar至少两个零块，后续全部必须零填充，防止忽略尾随成员。新私有目录失败只清理自身，SIGKILL/清理异常可留残余，不保证硬I/O时限/进程全内存上限/原子快照/恶意同账户或祖先竞态隔离。

源mode记录入报告；拒绝set-ID/sticky与不支持位；有任意执行位的文件只给所有者0700，其余0600，目录0700，不恢复组/其他权限，不运行归档代码。每文件写完独立有界重读核对hash/长度/mode，每包集合精确一致后写.cargo-checksum.json；原归档hash作为package字段，完整源文件hash作为files。另写绝对目录、offline=true的cargo-source.toml，不改工作区或CARGO_HOME配置。压缩归档及一次写后文件比较仍可能分配最多16MiB，不声称全局零复制。vendor.json为built:false/complete:false/published:false，执行位保留不是所有脚本可运行或跨平台构建验收。

## 实际失败及更正

首次预检用tarfile遍历显示23964普通成员、无PAX，隐藏了GNU长名头。首轮实际运行LOCKED_VENDOR_FAILED（/tmp/moss-r54-materialize.log/err），进程已退出且新输出已清理。原始固定头复查发现166个GNU长名头，首例num_enum的././@LongLink；未宣称原预检具有完整原始格式覆盖。添加有界GNU长名支持和实际fixture测试后才继续，保留首失败；没有放开通用扩展头或旧限额。

初始专项8/8、2930.752917ms；GNU支持后2/2、1087.926584ms；最终锁字段硬化后2/2、1051.54475ms。Python八用例覆盖真实gzip/tar、完整字节/checksum/mode、多输出旧输出不变、锁/归档漂移/空间不足、路径链接特殊/重复/冲突/setID/元数据、截断CRC/隐藏尾部、解压预算含填充/固定读取上限、大小写碰撞与输入链接、GNU长名与悬空/超限/内嵌NUL、完整锁成员/外部source/转义拒绝。

## 实物与离线解析

单独创建2GiB Case-sensitive APFS稀疏镜像/private/tmp/moss-lock-volume-7kstt5ho/sources.sparseimage，私有父目录0700/镜像0600，真实Case/case独立inode探针通过；原512MiB镜像不改。hdiutil create/attach提示deprecated但返回0，警告保存在/tmp/moss-r54-volume.log/attach.log。

修改后输出/private/tmp/moss-lock-volume-7kstt5ho/mount/moss-locked-vendor-r703wi3u，完整442包23964文件631274235字节，解压流650669568字节（含头/填充），31个执行成员；/tmp/moss-r54-materialize2.log成功。随后独立tarfile/文件系统读取逐成员原始字节/hash/集合/模式全部匹配，Cargo元数据额外442文件，static_vcruntime README.md/Readme.md独立inode。报告SHA256=6e9accb9dc9d0b513d8b7788817cc339bd49b98fd6b056bb98594927b3578b3f，配置SHA256=b020551598ad740b1108422a3589a1c39f147fdbef4d6a41e1e773001ac3fa6e；见/tmp/moss-r54-artifact.json。后续锁解析硬化未重复生成成功实物；独立全量锁成员核对为实际集合提供额外证据。

实际cargo metadata --manifest-path desktop/src-tauri/Cargo.toml --format-version 1 --locked --offline --config <新目录>/cargo-source.toml返回0，无stderr；443包含工作区根，全部442注册表manifest_path严格位于新vendor对应包目录。/tmp/moss-r54-metadata.json/err/exit为证据。未删依赖/改Cargo.lock/共享缓存/回退旧source；旧244目录源objc2-ui-kit和共享缓存bit-set失败仍是那些未改变命令的历史结果，不是本次新配置结果。metadata不运行构建脚本，不等于产品构建。

## 扩展许可盘点

复用collectNativeLicenses对本次完整metadata及已核对目录源盘点，另存/private/tmp/moss-lock-licenses-JILeOM，scope仍为resolve含build依赖非link-map，target标all-lock-resolve-platforms；原244清单保留。完整442依赖、732本地许可文件条目、15上游材料引用、236去重文本，33项未检测到全文（旧11项包含其中）；新增198包已纳入盘点，不代表审查通过。无自动选择SPDX或清除缺口；selectors0.41.0不复用仅绑定0.38.0的声明补充，保留新版本缺项。见/tmp/moss-r54-licenses.json；工具按文件名/显式license_file收集，可能遗漏嵌入声明，缺文本不等于无许可或禁止使用。首次盘点脚本保留在本轮工具记录，不宣称新增正式CLI。通知/版权/Apple SDK/Unicode/MPL源码提供修改说明/收件人持久访问/最终发包对应及整体npm/Node/Rust/系统组件仍未完成，complete:false。

## 剩余完整目标

需要完成干净产品构建及最终产物输入对应、完整许可审查和源码分发、发布者更新信任/正式签名公证/release、旧配置与加密历史迁移回滚/生产单消费者、长期后台功耗/异常退出/历史恢复deadline/WAL播放ENOENT问题、真实聊天唤醒连续ASR播报监听、右Ctrl安全插入/复制/Esc焦点权限剪贴板互斥、B1–B8历史设置项目Codex原交接微信默认Beam受限浏览器语音、视觉托盘穿透多DPI/Spaces睡眠、真实付款页手机实收、macOS授权正式安装回滚及Windows构建打包真机。release关闭，T1未整体验收、完整新版未交付、未安装；新目录源不是生产更新。

## 干净构建、后续中断与最终验证

新/private/tmp/moss-locked-build-Og3aKT/target执行cargo build --manifest-path desktop/src-tauri/Cargo.toml --locked --offline --config <vendor>/cargo-source.toml --target-dir <新target>，/tmp/moss-r54-build.log/exit记录3m16s完成、exit0。不是重复旧共享缓存构建；本次从新输出目录编译依赖，未启动GUI。二进制38871648字节，SHA256=695c9e72daec2ca7e52daef92eb895a672fe2a9a984a7a36c9408eddae6e4545。未单独重新生成前端，已有dist资源被嵌入；不是最终提交可重现/完整npm系统构建输入证明，不是正式bundle或产品发行。

构建后依赖文件检查AssertionError，后续读取StopIteration/FileNotFoundError：预期target/debug/deps目录不存在，未发现共享路径但也没有该目录的依赖文件可验证，原因未确定，不可把0匹配说成通过。二进制和顶层.d存在，metadata路径确认与此失败分别记录。随后源文件全量hash复核命令被工具30秒超时，中断后检查发现/tmp/moss-r54-build-artifact.json已写出23964源文件及442checksum文件验证完成的结果、无Python/hdiutil残留，但镜像仍附加。不可宣称原整个命令成功；按image路径detach返回无此文件或目录，核对实际设备后正常/dev/disk5 detach成功，日志disk5 ejected，最终hdiutil info无本任务镜像。以上失败/中断不触发重复成功构建或文件复核。镜像及构建产物保留。

/tmp/moss-r54-license-check.json独立验证747引用/236文本长度hash/private mode，inventorySHA256=3398ce21be21d22d1961e59c7a56fefc5a17adfd1cbf76315bb66d8a03f0bb47。/tmp/moss-r54-docs.log专项含文档130/130、8074.399875ms；/tmp/moss-r54-full.log完整1279/1279、98208.067667ms、exit0、0失败/取消/跳过，最大行用例12064.812875ms、worker receipt8009/exit8026ms。保留历史deadline失败，不宣称根治。无原生应用源码修改，未重复Rust/原生GUI/Swift生产构建/安装。git diff --check通过。
