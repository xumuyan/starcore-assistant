# SC-20261204-024 精确声明与原字节许可材料

北京时间2026-12-04 07:53:32 +08:00。起点52ff9ba132e16e28190baa0b1b57f7a5348c9197，工作区仅原.local/；根规则/PLAN/operatelog已读，无嵌套规则；未发现任务进程或源码镜像挂载。远端refs/heads/feat/global-dictation同哈希（/tmp/moss-r56-remote-initial.json），SC019–023已发布，无需重复推送。生产沐言/真实数据/配置未改。

## 核对上轮审计及空白失败

/tmp/moss-r55-audit-summary.json记录独立专项137/137、1262.69275ms，完整1282/1282、108014.607417ms，50,000条worker实际8261ms退出。初次PATH缺Node/npm导致未启动的失败日志保留；本轮直接指定既有Node24.15.0/Rust1.100.0进程环境，不改全局工具链。完整回归通过不等于历史超时根治。

上轮working diff干净，但committed diff exit2：jni-license-apache.txt:202 new blank line at EOF。原文SHA256 c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08与上游一致，不能通过删空行破坏逐字来源。新增根.gitattributes仅匹配`/licenses/native-supplements/jni-license-apache.txt`，`-text whitespace=-blank-at-eof`，防止换行转换并豁免其原文EOF空行。没有全局关闭whitespace检查，没有binary/-diff隐藏文本diff。

真实隔离Git测试用原始字节暂存，hash及最后两个换行保持；该文件EOF通过、其他代码/材料EOF仍exit2，该许可行尾空格仍exit2。git check-attr确认精确作用范围。旧批次在新规则下`git diff HEAD^ HEAD --check`通过，原审计exit2仍保留为当时事实。规则不替代材料hash检查，不将修改后的任意字节视为合法上游材料。

## selectors独立版本绑定

只读既有selectors-0.41.0.crate，与Cargo.lock SHA256=8322aebea94a6cc288ff884e8a49bdbceef60206c400c6c46d22e62fc4fd91a6一致；归档内VCS revision=34d25f741765a0bdb894f8271852e633299352d8、path=selectors。lib.rs 643字节、SHA256=d54c6e13e9e952dac17d209171df8657e3cae93beaddace4906150cdec8d02e9，文件头明确引用https://mozilla.org/MPL/2.0/。使用已核对的Mozilla官方全文3f3d9e0024b1921b067d6f7f88deb4a60cbe7a78e76c64e3f1d7fc3b779b9d04，不重新下载已成功取得的官方文本。

新增0.41.0专属manifest项，版本/表达式/repository/revision/path与声明完整源hash分别核对；collector仅增加此已审查版本，不泛化所有selectors版本。旧0.38.0绑定保持。两个版本lib.rs字节实际相同，首次新测试误断言hash必须不同导致20通过/1失败（/tmp/moss-r56-related.log）。保留该失败，修正为同字节仍独立revision绑定，错误revision拒绝/源漂移拒绝/未知版本即使改manifest也拒绝。修正后21/21、1011.800416ms；不以相同hash抹去不同包的版本来源。MPL-source-availability-notices-and-distribution-review-pending仍保留。

## r-efi嵌入全文

读取两个锁定版本README发现明确指向AUTHORS。AUTHORS包含完整MIT许可、COPYRIGHT署名及Apache/LGPL声明；此前许可文件名扫描未覆盖AUTHORS。没有全局把所有AUTHORS都当许可，新增两个精确版本的root blob补充：

| 版本 | archive SHA256 | revision | AUTHORS Git blob | bytes |
|---|---|---|---|---|
| 5.3.0 | 69cdb34c158ceb288df11e18b4bd39de994f6657d83847bdffdbd7f346754b0f | 97b55bed1c2c91dcbf787674849f05337ff80b33 | 7397b2bd6a8580d51fe7b23783f8f1a05fa70291 | 3693 |
| 6.0.0 | f8dcc9c7d52a811697d2151c701e0d08956f92b0e24136cf4cf27b57a6a0d9bf | 7e1b0322d31d625f81a5656096330934f9cd835d | 79c8b7c4a1dabcfbc718b7fe6d43b1892f9850cd | 3733 |

两归档与锁匹配，归档内AUTHORS的Git blob/长度与已保存固定revision根tree一致；6.0.0另外读取GitHub blob并核对字节。原始文本SHA256分别ff92bed461f50338dd703a9ba9aee496a425957873df1d91192776e4bdf5dda7与d027e91dbc9cdbb2f1190068e498bd6b61cff022b6a032b191021ba658d96111，逐字保存。树证据复用/tmp/moss-r55-tree-efi5.json与efi6.json，新证据/tmp/moss-r56-efi.json、efi-authors.txt。网络请求仅用于公共材料，无凭据和真实聊天。

原license表达式`MIT OR Apache-2.0 OR LGPL-2.1-or-later`保持，没有选择分支。许可库存“收集到全文”只表示有MIT完整条款，不表示Apache/LGPL全文俱全或最终法律义务清理；后两种在AUTHORS中仅是声明。保留全部版权及作者条目，不编造署名。Git树/HTTPS/hash身份仍不等于独立发布者认证或法律意见。

## 本轮实际验证

最终相关22/22、879.664042ms（/tmp/moss-r56-related3.log）：新Git负例、两个selectors版本隔离、未审查版本拒绝、r-efi两版本copyright/条款/表达式保留、revision交叉拒绝，以及旧authority/supplement错误路径/链接/篡改等测试。

只读挂载既有2GiB隔离源码镜像，以新补充对全部442包运行collector，源码树/归档/共享缓存不改，不重复构建、全源码比较、GUI或安装。输出/private/tmp/moss-lock-licenses-hfK0mM：732本地条目、31上游引用、240去重文本、21项缺全文（24减3）；complete:false，scope仍包括build依赖而非最终link-map。独立检查763引用长度/SHA256/0600、根0700通过，inventory SHA256=5a71b12ca8e36dfd2f6ce4c92253bb9dd63e4215733253b2f5170a6ced6c8165。见/tmp/moss-r56-licenses.json、license-check.json。镜像正常卸载disk5 ejected，hdiutil弃用警告保留，无强制卸载。

## 未完成的完整目标

release关闭，T1未整体验收、完整新版未交付、未安装。仍需21项全文（18项objc2家族/1项libappindicator-sys/2项winapi target）、NDK归属/Apple SDK及全部NOTICE/Unicode/MPL源码可得性/许可选项审查、完整npm/Node/Rust/system与持久分发、最终构建前端npmSDK及发行产物对应；签名公证发布者/更新信任/release；旧配置加密历史迁移回滚/生产单消费者；历史恢复超时WAL播放ENOENT/长期后台功耗和异常I/O；真实唤醒连续ASR/聊天播报监听恢复/右Ctrl安全写入复制Esc焦点权限；B1–B8与原工作流、Codex原聊天/微信/default Beam/受限浏览器语音；参考视觉托盘多DPI穿透Spaces睡眠；付款触发及手机实收；macOS正式安装回滚、Windows构建打包与真机。所有原预算、默认并发与release守卫保持。本轮许可进展不能代替这些验收。

最终验证：专项含文档142/142、1297.878708ms（/tmp/moss-r56-docs.log）；完整默认并发1287/1287、126620.009667ms、exit0、无失败/取消/跳过（/tmp/moss-r56-full.log/exit）。最大行14319.43475ms，worker receipt9590/exit9599ms，接近原10秒supervisor/15秒用例期限，历史失败及稳定性风险不撤销。所有已提交补充文本hash逐项匹配。未改原生应用代码，未重复构建/GUI/生产安装；git diff --check及上一批committed diff在新精确属性下通过，原exit2记录保留。
