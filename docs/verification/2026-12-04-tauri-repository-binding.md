# SC-20261204-027 缺失 repository 的精确来源绑定

北京时间2026-12-04 09:06:39 +08:00记录。第60轮从bb426ddf2ab57e314772d40da91807ec0e6af72e干净跟踪文件续作，原.local/未动；无相关probe/git/cargo/rustc/hdiutil残留。已读根规则、PLAN、日志，无嵌套规则。核实/tmp/moss-r59-independent-full.log/exit：1293/1293、125695.199583ms、exit0；已有构建与WebView成功不重跑。SC025/026推送低速失败，待本批普通push再次核对，不声称已上线。

## 来源和修改

libappindicator-sys 0.9.0的原repository为null，license为Apache-2.0 OR MIT。没有猜填该字段或从兄弟包直接继承许可。在tauri-apps/libappindicator-rs查询归档自身revision eafd1e3682a1247f595410266091e9684021cb6f的完整Git tree（truncated:false），确认sys/Cargo.toml与锁定归档Cargo.toml.orig逐字对应：356字节、Git blob 8cc6e196b2eef71bedbc00bf5b51ac2770d21353、SHA256 ffa544131659aeeff24cdf56faf7f89e0dcd4e1eb0f6e03b1616436eab4bc815。归档SHA256 6e9ec52138abedcc58dc17a7c6c0c00a2bdb4f3427c7f63fa97fd0d859155caf与Cargo.lock一致；VCS path为sys。

同树LICENSE-MIT：1109字节、blob 50e79e21ccd1454f00695108ae01eaff9569689a、SHA256 eb227437252b2a7a9c1fc342c93ade1f3d7ce38cc6dd754f613db07d53ceff0b；LICENSE-APACHE：10847字节、blob 16fe87b06e802f094b3fbb0894b137bca2b16ef1、SHA256 a60eea817514531668d7e00765731449fe14d059d3249e0bc93b36de45f759f2。Git blob响应重新计算长度/SHA1后保留原始文本，MIT中的2017–2021 qDot与2021 Tauri Apps Contributors版权未改写。两个选项均保留，不选分支。

采集器仅对这一精确name/version/null metadata/license/revision/path允许repositoryBinding；绑定字段必须完整且无未知字段，允许JSON字段重排；每次重新读取Cargo.toml.orig核对长度/SHA256/Git blob，继续检查归档VCS字段。材料输出单独记录已核对仓库与binding证据。未修改Cargo metadata、依赖或锁文件；不扩大其他包缺失repository时的行为。Git树/锁哈希关联不是发布者认证，归档校验为本轮实际验收步骤而非采集器每次自动执行的功能。

## 检查和结果

初次准备脚本import tomllib失败（环境Python无该模块），发生于任何写入前；随后通过精确锁块提取校验和核对，没有安装系统工具或改全局环境。原始证据/tmp/moss-r60-indicator-tree.json、indicator.json、indicator-Cargo.toml.orig。

初次相关23/23、529.189417ms（/tmp/moss-r60-related.log）。真实固定manifest成功；错版本、猜填repository、未知binding、路径越界、源码变化、软链接、错误revision、字段重排等测试及完整回归结果在执行后另记。无原生应用代码改动，本批不重复构建/GUI/安装。

只读挂载既有442包vendor，复用已验证metadata采集新库存/private/tmp/moss-lock-licenses-3tWDR9，正常卸载disk5（/tmp/moss-r60-attach.log、detach.log）。442包/732本地条目/33上游引用/765总引用/240不同文本/20缺少全文，complete:false。全部引用长度/SHA256/0600检查通过，库存SHA256 75acdc1b5fafafbf80ac9fdeb505d68c339383c5f4a42af07f1ff4ed7c4c8a43。原库存不覆盖；全文已在其他包出现，去重不删除本包来源关系。没有重新下载/物化/编译源码。hdiutil废弃提示与正常成功退出分别记录。

## 交付边界

缺项21降20仅代表材料收集：18个objc2家族与两个winapi目标库仍缺完整文本，Apple SDK派生版权/NOTICE/其他许可选项/NDK归属/MPL源代码与持久分发仍待处理。完整npm/SDK/build-script到最终产物对应、签名公证与更新信任、release、迁移回滚与生产单消费者、历史恢复超时/WAL/播放configured/ENOENT/ACK故障闭环、真实唤醒连续ASR播报恢复/右Ctrl写入复制Esc权限焦点/B1–B8、Codex原聊天/微信/默认Beam/受限浏览器语音、桌面视觉矩阵与付款手机实收、macOS安装回滚及Windows构建打包真机仍未验收。release关闭，T1未整体验收，完整新版未交付、未安装。未替换生产应用或读取真实凭据。

最终相关及文档146/146、998.968416ms；完整默认并发npm test 1296/1296、112616.5155ms、exit0，无失败/取消/跳过（/tmp/moss-r60-related2.log、full.log、full.exit）。最大行13076.08525ms，worker receipt7958/exit8002ms，全部250000次加密调用保持；本批未修改恢复实现，不能据此消除历史稳定性缺口。git diff --check通过。远端提交前API仍d5249a63fbc676415cf2232e2a3954836dbd4732（remote-before.json）。
