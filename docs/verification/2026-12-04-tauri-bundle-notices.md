# SC-20261204-031 应用资源携带前端许可

北京时间2026-12-04 10:13:47 +08:00记录，第64轮起点4c716c292b4f66236bb33ca644dcc16850ba7059。已读规则/PLAN/operatelog，无嵌套规则；跟踪文件干净、原.local/不动，无相关残留。核实第63轮独立专项133/133、1597.638166ms，以及完整1308/1308、87767.992167ms原日志，未为复验重跑。旧普通push128保留；本轮ls-remote查询20s超时，随后无git残留，不能当作远端更新。

## 实现

旧Tauri bundle配置无resources映射，现存构建包Contents/Resources仅icon.icns。前端附件可作为frontendDist被嵌入但这不等于独立可读取分发文件。本批新增精确资源映射：../../dist/desktop-probe/THIRD_PARTY_LICENSES.txt → THIRD_PARTY_LICENSES.txt，macOS包内为Contents/Resources/THIRD_PARTY_LICENSES.txt。

新增bundle-notices.mjs仅只读核验源/包内原字节，逐层拒绝链接、nofollow/nonblock打开最终文件、fstat普通非空/16MiB、size+1读取拒绝长度变化，产生路径/长度/SHA256/acceptance记录。package-probe与build-runtime-probe均在签名后/源码稳定断言前核验，再写入各自manifest/build.json；缺失或不同则构建失败并沿用已有owned output清理。历史verifyArtifact/旧包copy-only入口行为不改，不追溯宣称旧包合格。固定映射不更改CSP/ACL/release/生产设置/数据。

限制：包内附件可用Finder查看包内容直接读取，未新增用户界面入口，易发现性未验收。资源与构建输出相同仅为字节携带，不证明锁归档/法律批准/不可变快照/完整native与SDK或最终来源；祖先检查与打开有竞争，不能防同账号恶意替换，非硬I/O限时。只检查本批frontend附件，不冒称全产品许可。

## 实际验证

专项20/20、2446.979209ms，覆盖真实字节/不变性/变更/空/缺失/目录/超大/链接/祖先链接拒绝，资源映射与两个打包路径顺序；原probe和打包测试保留（/tmp/moss-r64-related.log）。

显式build-runtime-probe --runtime /private/tmp/moss-node-runtime-xETdGY成功exit0，产物/private/tmp/moss-runtime-package-6ZI6mg。复用官方Node，不下载、不更改共享依赖，不安装或启动新包。一次等候/进程查看命令20s超时，随后先核实实际build.log/exit0及无cargo/rustc/codesign残留，不把该超时命令当成功，也未重复构建。

新包附件25331字节，SHA256 8162a18e68905c640dacfc9c0efbd19261541c690fd241b22199463915093dab；独立Python三方比较：包内附件=本次dist文件=第63轮/private/tmp/moss-js-build-x8BnUE/frontend/THIRD_PARTY_LICENSES.txt。因此复用上轮12归档472选定输入/14原许可核验，不重复下载或改写旧证据。build.json记录的bytes/SHA匹配，codesign --verify --deep --strict独立通过。bundle SHA256 6e71f7f9fdf276e80c257c343b57d7957554d659aa177e7f9484610cdcfb1594；main SHA256 943914515db321bea1c163890a5940779eca3ff806ad869588da143777c72880。buildCommit为4c716c2完整哈希、dirty:true，不是最终提交不可变构建证明。

构建/产物证据：/tmp/moss-r64-build.log/exit、artifact.json。最终完整回归、非安装mac构建及文档结果另记。未做WebView/真机/付款/语音验收，不以打包代替。

## 完整目标仍未验收

20native许可全文、Apple SDK/NOTICE/全版本版权/MPL持久源码分发、正式签名公证更新信任与release、历史恢复期限/WAL/播放configured/ENOENT/ACK稳定性、旧配置加密历史迁移回滚与生产单消费者、B1–B8/真实唤醒连续ASR播报/右Ctrl写入复制Esc权限焦点、Codex原聊天/微信/默认Beam/受限浏览器语音、视觉桌面矩阵/付款手机实收、macOS正式安装回滚及Windows打包真机交付仍未完成。T1未整体验收，完整新版未交付、未安装，release继续关闭。

最终默认并发npm test 1312/1312、87424.704166ms、exit0，无失败/取消/跳过（/tmp/moss-r64-full.log/exit）；文档127/127、581.420542ms；非安装npm run build:mac:check exit0/APP_BUILT（/tmp/moss-r64-mac.log/exit），git diff --check通过。最大行11974.940792ms、worker receipt7341/exit7422ms，250000加密调用保持，不关闭历史稳定性故障。API独立查询远端仍e5bff7bc36f6801c3c3900f492a8d673f463391d（/tmp/moss-r64-remote-before.txt），待本批普通push。
