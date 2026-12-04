# SC-20261204-028 JavaScript 构建输入观察

北京时间2026-12-04 09:17:17 +08:00记录。第61轮从1790ebfe604eea255180938e336d805453bf3948继续，跟踪文件干净，仅原.local/未跟踪，无相关probe/git/cargo/rustc/hdiutil残留。已读规则、PLAN与日志，无嵌套规则。核实第60轮独立专项16/16、489.629791ms；复用已有1296项完整回归、原生68项/构建/WebView成功记录，不重新安装或改真实数据。

## 填补的缺口

旧buildInputStamp仅包含仓库desktop/src/package.json/package-lock.json，不覆盖实际node_modules字节；前端与sidecar的esbuild metafile未保存。新增显式 `node desktop/build-javascript-evidence.mjs --isolated` 工具，在新建私有临时目录实际构建probe前端、恢复worker及sidecar，记录三个图各自输入、输出字节贡献与外部导入。合并图后读取实际文件，记录路径/长度/SHA256，包manifest版本与npm lock v3核对并记录integrity字符串；辅助HTML/构建脚本/前端许可和包manifest另列。生成六个产物的长度/SHA256及工具版本记录，最后exclusive写evidence.json。失败只移除本次自建输出目录。

build-sidecar新增bundleSidecarEvidence返回code及两个esbuild结果；原bundleSidecar接口仍返回原code，100000字节预算、node:外部依赖、警告拒绝、固定worker注入保持。前端只导出原licenseFiles映射供证据使用，原构建调用行为保持。新工具默认不运行、不构建native、不安装/启动应用，不读取.local/或凭据，不改变release开关。

观察器只允许desktop/src/node_modules及两个根manifest；拒绝绝对路径、控制字符、反斜杠、空段/dot/父路径、每层软链接、非普通文件、单文件16MiB以上、总读取128MiB以上、10000项以上。用nofollow/nonblock、size+1读取，普通空文件允许；不修复文件或猜测虚拟模块。包锁路径、version及integrity格式必须存在，拒绝link包与版本不符；包括scope/nested node_modules路径识别。没有把integrity字符串当作已验证的npm压缩归档。

## 实际结果

初次专项17/17、2068.263292ms（/tmp/moss-r61-related.log），含真实隔离构建、逐产物hash、输入变化、锁版本偏差、私有路径/遍历/软链接/超大文件拒绝、显式CLI参数及原sidecar/runtime-build行为测试。后续补三个图和工具版本断言，最终结果另记。

实际CLI构建exit0（/tmp/moss-r61-build.log/exit），新产物/private/tmp/moss-js-build-2tvIIs/evidence.json：494唯一esbuild输入、22辅助输入、12个图中npm包、6产物；frontend471、restore-worker5、sidecar20图输入，跨图去重保留各图关系。Python独立重新读取全部516输入与6产物核对长度/SHA256通过（/tmp/moss-r61-artifact.json）。证据SHA256 8e31076095cddf3b1ae0fa8a4cf31f245329787dc707a9f35ca7d20d7a3e5dca。未复制/覆盖旧构建或dist；本工具实际构建有新验证目的，不是重复旧native构建获取PASS。

## 严格边界

这是post-build-esbuild-input-observation-only，complete:false。构建后读到的文件不等于不可变构建快照；并发修改后恢复、祖先目录竞争、原始npm归档完整性、esbuild/Node二进制真实性、插件/系统隐式输入不在证明范围。没有记录工具环境或私人值；工具版本是观察，不是工具二进制hash。最终产物对应还缺Cargo/native最终链接、SDK/build-script/完整工具链输入与最终应用封装对应；没有把本次JS输出绑定至旧native二进制。此报告不是可复现构建证明、最终SBOM或发行许可。

20许可全文缺项、版权NOTICE/Apple SDK/MPL持久源码分发、正式签名公证更新信任/release、历史恢复/WAL/播放configured/ENOENT/ACK稳定性、迁移回滚与生产单消费者、真实唤醒连续ASR播报恢复/右Ctrl安全写入复制Esc权限焦点/B1–B8、Codex原聊天/微信/默认Beam/受限浏览器语音、桌面矩阵与付款手机实收、macOS正式安装回滚/Windows构建打包真机仍未验收。T1未整体验收，完整新版未交付、未安装。SC025–027仍待普通push并精确远端核对，不把本地提交写成线上更新。

最终默认并发完整npm test 1301/1301、79058.951125ms、exit0，无失败/取消/跳过（/tmp/moss-r61-full.log/exit）。最大行11736.551209ms、worker receipt7466/exit7500ms、crypto250000调用保持；非历史稳定性闭环。含文档专项首次140/141因日志字段空格失败，修正后文档124/124、502.786042ms；失败与修复分别保留。实际隔离JS构建通过，未运行native重建/安装/新真机验收。git diff --check通过。提交前API远端仍d5249a63fbc676415cf2232e2a3954836dbd4732。
