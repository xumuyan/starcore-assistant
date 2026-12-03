# SC-20261204-023 完整锁集合的上游许可全文补充

北京时间2026-12-04 07:32:20 +08:00，起点86d42e99f836de8d6fb1fc1fe786c775079f6744。根AGENTS/PLAN/operatelog已读，无额外嵌套规则，跟踪工作区干净，仅原.local/；进程检查无本任务遗留，两个源码镜像均未挂载。远端本次查询返回014cf46be77d7e141521adbfa20040f8cb23c08b，SC019–022尚未发布，不将以前超时当成功。

## 上轮证据校正（不重复成功操作）

核对/tmp/moss-r54-audit-summary.json及原始日志：独立专项131/131、4619.999ms，完整1279/1279、109011.182667ms、exit0，50,000条worker实际exit8503ms。与实现阶段130/130、98208.067667ms、exit8026ms分别保留，不证明历史deadline根治。没有重跑未变的构建、源码全比较或WebView。

上轮独立审计在target/debug/build/.../out找到313份.d，其中311引用隔离vendor，无共享Cargo源码路径；前一次只查target/debug/deps的AssertionError/StopIteration/FileNotFoundError不能推导依赖记录不存在。原始失败保留，现补正查找范围不足的结论。顶层二进制38,871,648字节及695c9e72daec2ca7e52daef92eb895a672fe2a9a984a7a36c9408eddae6e4545证据沿用；.d不是所有构建脚本、npm、前端现有dist、系统SDK或最终安装产物输入完整证明。

原实物审计已完成源码比较，随后许可计数断言失败：22项没有材料，加11项declaration-only，合计33项缺全文。“有材料”不等于“有全文”。不删除该失败、不将整份初始脚本记通过；本轮使用inventory.review和kind区分，沿用33为本批起点。

## 新增材料和来源

从已锁定442归档读取对应.cargo_vcs_info.json（不重新下载归档），结合上一轮Cargo metadata的版本/原始license/repository。读取GitHub HTTPS固定revision的根tree及blob响应，核对tree条目path/type/size/SHA1、blob编码/长度及`SHA1('blob '+length+'\0'+bytes)`，计算SHA256；原始字节保存，不改换行、不补造版权。树记录/tmp/moss-r55-tree-{dlopen,jni,ndk,context,webview,webview-macros}.json和材料摘要/tmp/moss-r55-materials.json。请求15秒socket timeout、响应读取上限，属于本次受控取材操作，不是新增通用安全下载器或硬进程期限保证；HTTPS与Git对象身份不等于独立发布者签名。

| 包 | 版本 | VCS路径 | revision | 文本 |
|---|---|---|---|---|
| dlopen2 | 0.8.2 | dlopen2 | cc80e4a0a90d499b677fdf7743699b4b3a43a989 | MIT |
| dlopen2_derive | 0.4.3 | dlopen2-derive | 同上 | MIT |
| jni-sys-macros | 0.4.1 | jni-sys-macros | 64d77b7a5f119d7b55b4e2c169a4668067ff59e6 | MIT及Apache-2.0 |
| ndk | 0.9.0 | ndk | 49bbbba16c58ff63cb8a0ad0eca5a9fb7ecaec25 | MIT及Apache-2.0 |
| ndk-sys | 0.6.0+11769913 | ndk-sys | 同上 | MIT及Apache-2.0 |
| ndk-context | 0.1.1 | ndk-context | 10f2ba388fca20f7349996ebae26ccda7a6fda5c | MIT及Apache-2.0 |
| webview2-com | 0.39.1 | crates/webview2-com | edc2caf886175ccaebe86078c9cfe1ae2a187328 | MIT |
| webview2-com-sys | 0.39.1 | crates/bindings | 同上 | MIT |
| webview2-com-macros | 0.8.1 | crates/callback-macros | dffa41a8a46d3f5565eefbff2de57d38d399f158 | MIT |

新增六份原文（dlopen一份、jni两份、ndk两份、webview一份），九个包新增13个引用。ndk-context固定revision两文本blob与ndk一致，复用同一字节文件；WebView macros不同revision根LICENSE blob一致，单独核对tree后复用。manifest仍逐包绑定精确版本/license/repository/revision/pathInVcs及文件blob/SHA256/长度。保留所有OR选项，没有自动选择SPDX或宣称版权与发行条款清理完成。NDK MIT原文无具体版权署名，保留其“The above copyright notice”原样，归属核查另待办，不填写模板署名。

本次另读r-efi两个锁定revision根tree，未见根LICENSE条目，不据此填入其他项目文本，缺项保留。libappindicator-sys metadata无repository；winapi两target包无VCS；objc2/Apple SDK、selectors0.41.0等尚待分别补证。不静默把0.38.0的声明绑定复用到0.41.0。

## 验证与实物

相关测试18/18、259.648375ms（/tmp/moss-r55-related.log）：新增逐九包真实manifest材料校验、全文/完整OR选项/complete:false、版本变化不套用、VCS子目录漂移拒绝、版权原字节和NDK不编造署名；旧篡改/链接/重复/错误blob/authority tests均保留。

为读取新材料生成新库存，本轮仅只读挂载既有2GiB镜像，没有还原、构建、写入源码树或共享缓存。复用collectNativeLicenses对全部442 metadata执行新补充验证，产物/private/tmp/moss-lock-licenses-gwi1Sx（原库存保留）：732本地文件条目、28上游引用、238去重文本，24项缺全文（33减九），完整许可clearance仍false。比九个包仅多两份去重文本，因为部分字节已出现在其他包中；去重不意味着能省略各包归属或通知。

/tmp/moss-r55-license-check.json独立核对760引用的长度、SHA256及文件0600，根0700，inventory SHA256=1dcb15f85b93d9ca7b7230470bd5047f1af67425021d1794aa8c8cc70394c69c；complete:false。生成清单target为all-lock-resolve-platforms、scope仍resolve含build依赖非最终link-map。磁盘只读挂载及正常卸载成功，/tmp/moss-r55-detach.log记录disk5 ejected。hdiutil弃用警告保留，未强制卸载或重复成功源码比较。

## 完整交付范围与阻碍

release关闭、T1未整体验收、完整新版未交付、未安装。仍需24项全文及Apple SDK/版权/NOTICE/Unicode/MPL义务和完整npm/Node/Rust/系统组件清单、持久源码分发与最终产物对应；正式发布者信任/签名公证/更新/release；迁移回滚/生产单消费者/长期稳定功耗/恢复超时WAL播放ENOENT历史问题；真实唤醒连续ASR/聊天播报监听、右Ctrl安全写入/复制/Esc焦点权限互斥；B1–B8历史设置项目Codex原聊天微信提醒默认Beam受限浏览器语音；视觉托盘穿透多DPI/Spaces/睡眠；付款页手机实收、macOS正式安装回滚及Windows构建打包真机。取材和自动测试不能替代用户设备/权限/真实服务/签名身份验收。本次没有调用付费模型、访问真实聊天数据或替换正式沐言。

最终验证：专项含文档137/137、719.485ms（/tmp/moss-r55-docs.log）；完整默认并发1282/1282、94022.176541ms、exit0、无失败/取消/跳过（/tmp/moss-r55-full.log/exit）。最大行用例9578.114125ms、worker receipt6714/exit6739ms；历史deadline失败保留。/tmp/moss-r55-provenance.json额外逐九包核对归档SHA256、归档内VCS和新增材料Git blob/SHA256/长度全部匹配。未重建未改动的原生/GUI/生产应用，git diff --check通过。
