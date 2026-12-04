# SC-20261204-030 前端构建图许可随产物携带

北京时间2026-12-04 09:55:26 +08:00记录，第63轮从e5bff7bc36f6801c3c3900f492a8d673f463391d继续。规则/PLAN/日志已读，无嵌套规则；跟踪文件干净、仅原.local/，无相关probe/git/cargo/rustc/hdiutil残留。ls-remote与本地相同，不重复推送旧成果。第62轮独立127/127、1655.090792ms日志已核实，旧1304完整回归与12归档核验结果复用。

## 发现与修改

旧build-frontend固定许可列表只含9个probe包，实际probe图有12包，遗漏framer-motion、motion-dom、motion-utils三份MIT原文。Tauri旧输出只选LICENSE-MIT。新增frontend-notices.mjs按esbuild实际输入收集去重包根，支持scoped/nested路径，不从手写包名单推断完整性。读取各包根package.json和LICENSE/COPYING/NOTICE/COPYRIGHT类文件，保留全部匹配文本、原声明与包路径，不自动选OR分支。framer-motion Copyright (c) 2018 Framer B.V.与motion-dom/utils Copyright (c) 2024 Motion B.V.原文保留。Tauri的LICENSE-MIT、LICENSE-APACHE-2.0、LICENSE.spdx均随产物携带。

noticePackages/licenseFiles旧导出保留兼容，实际生成改用构建图。buildFrontend返回原esbuild结果并附noticeInputs；build-javascript-evidence以这些实际读取文件和新collector脚本记录辅助输入，不再依赖固定列表。仅构建许可附件改变，前端交互、语音、数据、协议、运行时开关不改。

collector对输入路径遍历/控制字符/反斜杠/缺包拒绝，逐层拒链接，最终nofollow/nonblock、普通文件/非空/1MiB上限、size+1读取、fatal UTF8、总16MiB、图10000输入、每包目录20000项/100许可文件限制。缺许可/非法manifest/非法文本则构建失败，不悄悄省略。普通目录匹配许可名也拒绝，不递归假称全包法律审查。固定标题包装外保留原换行和BOM，不重写版权。

## 实际验证

首次专项23通过/1失败（/tmp/moss-r63-related.log）：测试错误要求preview也包含Motion。独立实际图显示preview仅7包，probe12包；正确要求是每个图实际引用包都覆盖，而不是让preview凭空引入Motion。第一次脚本文本替换没有匹配，related2.log再次23通过/1失败，读取实际测试行后精确修正；两次失败均保留。修正后相关24/24、2186.172959ms（related3.log），含preview/probe真实构建、逐图包/原许可字节、负例/原效果和probe回归。预览明确不包含Motion标题，probe明确要求三份原文；未删除覆盖断言。

实际显式隔离CLI exit0（/tmp/moss-r63-build.log/exit），新目录/private/tmp/moss-js-build-x8BnUE，未覆盖旧dist/旧证据；494图输入、31辅助输入、12包、6产物。evidence SHA256 48c4cca916555c0d2272daa992c05d5eacea9f097e563e6d72bec6cca7ed9f4f，complete:false。新许可附件25331字节。

复用/private/tmp/moss-npm-archives-xfgwldke的12个已锁定归档，无下载/npm install/包脚本执行；新evidence运行离线checker exit0，472个选定npm输入及12manifest与归档/已安装字节一致（/tmp/moss-r63-comparison.json/err/exit）。Python独立直接打开tar读取所有已记录许可文件，确认每份原始bytes均包含在实际THIRD_PARTY_LICENSES.txt、hash匹配；六产物hash/长度逐一复核通过（/tmp/moss-r63-artifact.json）。旧494/22/464证据保留，不追溯改变；新增辅助脚本和许可使辅助31、npm去重472。

最终文档/完整回归结果另记。未改原生代码，不重复原生构建/WebView或镜像物化，没有安装、签名替换、真实配置/数据修改或新真机验收。

## 边界和完整目标

这是实际前端图包根许可携带，不是完整产品许可清理。包内嵌套版权/源码内NOTICE、源码持久分发、构建工具/Node/native/SDK、全版本义务仍须审查；收集到文件不等于法律许可全文或发行批准。按图可能保留被tree-shaking删除代码的包许可，不声称最终机器码最小SBOM。未知包无根许可会失败；附加noticeInputs仅为事后观察，无原子快照/祖先目录竞争防护/硬I/O时间限。前端产物未安装，旧native二进制不自动绑定新附件。

20项native许可全文、Apple SDK/版权NOTICE/MPL持久源码分发、正式签名公证更新信任/release、历史恢复/WAL/播放configured/ENOENT/ACK稳定性、旧配置加密历史迁移回滚与生产单消费者、真实唤醒连续ASR播报/右Ctrl写入复制Esc权限焦点/B1–B8、Codex原聊天/微信/默认Beam/受限浏览器语音、桌面矩阵/付款手机实收、macOS正式安装回滚和Windows构建打包真机均保持未验收。T1未整体验收，完整新版未交付、未安装，release继续关闭。

最终默认并发npm test 1308/1308、87767.992167ms、exit0，无失败/取消/跳过（/tmp/moss-r63-full.log/exit）；文档126/126、557.727708ms通过，git diff --check通过。最大行13751.764584ms、worker receipt8692/exit8728ms，全部250000加密调用保持；接近原期限，历史稳定性仍未闭环。本轮未执行native重建或安装/真机验收。
