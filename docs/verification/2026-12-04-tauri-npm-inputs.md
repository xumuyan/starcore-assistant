# SC-20261204-029 npm归档与选定构建输入对应

北京时间2026-12-04 09:35:38 +08:00记录，第62轮从f930735f8950ae2e0d2bc2def8c961d08c288e8a继续。初始跟踪文件干净、原.local/未动，无相关probe/git/cargo/rustc/hdiutil残留。根规则/PLAN/日志已读，无嵌套规则。远端ls-remote与本地一致，SC025–028已上线，不重复推送旧成果。第61轮独立专项141/141、2487.592333ms原日志已核对；复用已有1301完整回归及构建记录。

## 实现

新增离线只读 `desktop/check-npm-build-inputs.py`，显式提供evidence/root/archives。复用已记录的JS构建evidence与原package-lock.json，要求锁文件hash未漂移；包路径/版本/integrity必须匹配，严格SHA512 base64解码64字节。归档按其SHA512十六进制命名，在解析前重新核对完整压缩字节。不联网、不提取、不执行包脚本、不写node_modules/npm缓存/旧证据、不修改release开关。

按npm package/前缀读取tar普通文件，拒绝遍历/控制字符/反斜杠/重复/链接/特殊/sparse/PAX条目；允许普通目录；gzip读到EOF校验CRC。限制单压缩包16MiB、每包膨胀64MiB、单成员16MiB、20000成员、所有压缩128MiB/膨胀512MiB、2000包记录/20000输入。复用已有nofollow/nonblock/size+1只读函数，逐层拒链接。对构建图和辅助记录的npm输入去重，nested路径选择最长包归属；冲突/无归属/缺成员拒绝。对每包重新核对归档package.json名称/版本/hash与已安装manifest字节，再核对选定成员的记录hash/长度和已安装字节。输出另行comparison，不改旧evidence中的false。

## 实际操作和结果

本机.npm缓存没有这12包对应SHA512归档。首次准备脚本仅允许官方registry域名，发现锁resolved来自registry.npmmirror.com后AssertionError停止，exit1；/private/tmp/moss-npm-archives-xfgwldke检查为空，未下载或写入归档。保留/tmp/moss-r62-download.log/exit，不更改锁文件或放宽hash。

随后按精确包名/版本从HTTPS registry.npmjs.org下载，不允许重定向；20秒网络timeout、每包16MiB读取上限、SHA512核验后exclusive0600写入原空私有目录，不执行npm install。不声称认证原镜像URL或发布者。12包全部与原锁integrity一致，5465422压缩字节（/tmp/moss-r62-download2.log/exit，exit0）。这些是本轮新增下载，不重复旧成功构建。目录未安装、未发布。

复用/private/tmp/moss-js-build-2tvIIs/evidence.json运行实际checker，exit0；12包manifest与464个选定npm输入字节通过，complete:false（/tmp/moss-r62-comparison.json、err、exit）。494图输入中含本地源码，22辅助输入中含脚本/HTML等，因此npm去重成员数不等于516；本工具只声称464npm输入与归档相符。每包有archive SHA256/锁SHA512/压缩长度/匹配数，原evidence hash保持8e31076095cddf3b1ae0fa8a4cf31f245329787dc707a9f35ca7d20d7a3e5dca。没有重跑JS/native构建、WebView、物化/挂载镜像或安装应用。

初次Node专项2/2（内含Python5例）、964.977667ms；随后增加冲突记录/缺成员/错误manifest例，最终专项与完整结果另记。测试使用真实合成gzip/tar、锁完整性、源/manifest变更、链接、未绑定输入、不安全/重复成员和截断gzip。没有改超时或旧断言。

## 未覆盖边界

acceptance为lock-archive-selected-input-comparison-only。仅选定记录输入与包manifest，不是整个node_modules成员/文件权限对应。tarfile可处理GNU扩展；不声称逐原始tar头完整规范验证，字节上限包括元数据。现有只读工具的祖先路径竞争、文件读取后修改、硬链接/同账户攻击、无硬I/O截止/总内存进程限制仍存在。原锁完整性不是发布者认证、许可审查或旧构建时刻的不可变快照。源码输入选择来自旧记录，不证明图外隐式执行文件、Node/esbuild二进制、SDK/native最终链接、完整应用封装/签名来源。原报告不被追溯改写为完整证明；npm源码持久分发未完成。

20项native许可全文/版权NOTICE/Apple SDK/MPL持久源码分发、签名公证更新信任/release、历史恢复/WAL/播放configured/ENOENT/ACK稳定性、迁移回滚与生产单消费者、真实唤醒连续ASR播报/右Ctrl写入复制Esc权限焦点/B1–B8、Codex原聊天/微信/默认Beam/受限浏览器语音、桌面矩阵/付款手机实收、macOS正式安装回滚和Windows构建打包真机全部保留未验收。T1未整体验收，完整新版未交付、未安装，release关闭。

最终专项含文档127/127、1301.566542ms（Python6例）；完整默认并发npm test 1304/1304、80203.063791ms、exit0，零失败/取消/跳过（/tmp/moss-r62-related2.log、full.log/exit）。最大行11372.531792ms、worker receipt6645/exit6692ms、crypto250000调用保持，历史稳定性未闭环。归档集合/全部SHA256+SHA512+长度/0600及根0700独立复核通过；comparison SHA256 38d60a5d51fc07c9ebee54cb337dc2e04ae37d023786fd19be33a179ea3644da（/tmp/moss-r62-artifact.json）。git diff --check通过；无native改动，不重复构建/安装。
