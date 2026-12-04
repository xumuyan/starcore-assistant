# SC-20261204-032 打包指纹排除私人目录

北京时间2026-12-04 10:23:14 +08:00记录，第65轮起点0d091bcdaf36fb07c4dd2ba2cf5476658bc8ac18，跟踪文件干净，仅原.local/，无git/cargo/rustc/probe/hdiutil残留。已读规则、PLAN、日志，无嵌套规则。核实/tmp/moss-r64-independent-check-runtime.log独立147/147、2265.471208ms和完整1312/1312、87424.704166ms、exit0，复用旧包/许可验收，不重复下载、构建和完整回归来取得旧分项PASS。旧推送128保留；本轮ls-remote10s低速失败退出128，不能称线上更新。

## 发现及修复

继续20许可缺项时查询block2精确版本b4167b582b2f75f9a1be75495c41b765344fd03c的完整Git树，truncated:false，仅找到已有LICENSE.md声明，没有新的许可全文（/tmp/moss-r65-objc-tree.json）。未添加猜测文本，库存仍20项，不扩张为全部objc版本已查。

随后打包入口审查发现packageProbe的sourceStamp对整个仓库git ls-files和所有untracked做hash，可能触及.local/私人数据；未运行这个旧入口去读取真实私人文件。buildRuntimeProbe已有desktop/src/两份root manifest范围。本批仅提取这份已定义范围到共享build-input-stamp.mjs，并让sourceStamp(directory=root)委托它，保留公开导出。旧包manifest新增buildInputScope，不追溯改写旧摘要；runtime build scope与摘要格式不变。

固定Object.freeze输入列表：desktop、src、package.json、package-lock.json。git列举与dirty查询均限定pathspec；包括范围内tracked/untracked源码，不遍历无关目录；HEAD commit保留。对候选相对路径拒绝越界/控制符/反斜杠，逐层拒链接；最终nofollow/nonblock打开/fstat普通文件、16MiB限额、64KiB流式hash、size+1检测增长/截断，允许空普通文件。保留路径/权限/文件SHA混合规则、10000文件限制、30s Git检查期限。两个packager原先的构建前后稳定断言、复制/签名/许可资源检查均保留，不添加生产启动/安装/权限操作。

这不是完整构建证明：node_modules/二进制工具/环境/SDK与全部隐含输入不在scope；dirty是范围内状态，不是整个仓库状态。路径检查不是原子快照，根/祖先并发竞争、同长度内容替换仍未排除，无硬文件I/O限时。只读64KiB分块不是全流程内存/RSS/性能改善证明。Git自身仍读取正常索引配置，未承诺沙盒隔离同账号恶意配置。

## 验证

首次专项16通过/1清理失败（/tmp/moss-r65-related.log）：synthetic .local/blocked不可读目录导致after cleanup ENOTEMPTY。读取残留后第一次删除也因相同权限失败；检查路径/归属后仅恢复该合成目录权限并用rmdir清理其空父目录。测试改为try/finally在root清理前恢复权限，未改真实.local/权限。随后17/17、2925.254583ms（related2.log）。新增测试要求两个入口均忽略synthetic staged private file/不可读目录/坏链接，而范围内变化必须dirty并拒稳定断言；跟踪输入的链接祖先必须拒绝。额外补充独立预期摘要比对及冻结列表/空文件测试。

实际只读调用三个入口buildInputStamp、sourceStamp、runtime再导出，均返回相同范围内结果（/tmp/moss-r65-stamp.json）：commit0d091bc完整哈希、dirty:true、sourceSha256 e2e1a67371ee43847579e0913fe1f9d5be6717568d86a8f7b0a6459414993278。记录只表示当时工作区，不是最终commit构建产物。未重打包或运行旧全仓枚举，不读取真实.local/内容。最终专项/文档/完整回归另记。

## 未完成的完整目标

20native许可全文、其余法律/SDK/NOTICE/MPL持久源码分发、最终产物来源/正式签名公证/更新信任/release、历史恢复/WAL/播放configured/ENOENT/ACK稳定性、迁移回滚/生产单消费者、真实语音听写与B1–B8、Codex原聊天/微信/默认Beam/浏览器语音、视觉桌面矩阵/付款手机实收、macOS正式安装回滚和Windows构建封装真机仍未验收。复用第64轮native构建/包验收，本批不改原生代码、不运行新包/安装/真实数据。T1未整体验收，完整新版未交付、未安装，release继续关闭。

最终相关含文档145/145、3645.302708ms（/tmp/moss-r65-related3.log）；完整默认并发npm test 1316/1316、85749.705542ms、exit0，零失败/取消/跳过（/tmp/moss-r65-full.log/exit），git diff --check通过。最大行12949.470416ms、worker receipt8176/exit8253ms、250000加密调用；不关闭历史稳定性问题。API实时核实远端仍e5bff7bc36f6801c3c3900f492a8d673f463391d（/tmp/moss-r65-remote-api-before.json），未上线结论保持至普通push核对。未重打包/原生构建/安装/真机验收。
