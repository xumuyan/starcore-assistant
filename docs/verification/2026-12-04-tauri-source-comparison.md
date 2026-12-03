# SC-20261204-017 原生源码归档与缓存字节核对

2026-12-04 05:25:08 +08:00。起点c2c3943401a38b1baa1ff4cffa0c40a2f89cae9c，跟踪干净仅原.local/；根AGENTS/PLAN/operatelog已读，无其他AGENTS或任务probe/cargo/rustc/git-remote残留。读取/tmp/moss-r48-audit-final.json，核实上轮1258/1258完整及134/134专项、完整目标未通过；不重跑旧构建/GUI/安装/归档生成。远端只读ls-remote20秒ETIMEDOUT，上轮015/016推送状态仍未知。

## 实现

新增desktop/check-native-sources.py，显式--staged及--cache，Python3标准库，只读核对既存归档与缓存，不提取文件、不写缓存、不执行crate代码、不联网。输出JSON到stdout，失败固定stderr/exit1，不输出半份成功报告。源清单hash绑定报告；保持complete:false/published:false及acceptance=archive-cache-byte-comparison-only。

manifest为16轮格式，244当前成员只是本次实际材料；工具上限2000包。校验固定目标/状态/来源/每包路径/名字/版本/重复项、归档hash和长度；它信任输入manifest中的hash，不独立解析lock或认证发布者。归档16MiB/压缩总量128MiB、每包解压字节64MiB（包括tar元数据，解压先限量）、单成员16MiB/20000成员/内容总512MiB、缓存遍历25000项/深20；普通文件打开O_NOFOLLOW/O_NONBLOCK/fstat/size+1，逐级拒绝成员链接。只接收普通文件tar成员，拒绝链接/目录/特殊/sparse/重复/保留.cargo-ok/越界/错误包前缀；字节完全一致且缓存成员集合相等才通过。只允许额外.cargo-ok且必须原字节{"v":1}。空源码文件允许，其他额外源码拒绝。

限量不是进程RSS上限或系统I/O硬截止；没有原子快照，同账户/祖先替换和核对后变更未解决。观察缓存并不证明历史/最终构建实际输入、patch、最终链接图或发布者信任。未检查文件权限与tar权限等价、源码提供/通知/收件人访问义务；本工具不声称这些完成。

## 实际结果及保留的失败

- 首次专项/tmp/moss-r49-related.log：Node2/2（内部Python6项），1189.470125ms。
- 只读目录预检244归档9854普通成员、104835507内容字节，缓存额外文件均.cargo-ok；这是目录预检，不是完整对应性成功。
- 实际CLI读取既有/private/tmp/moss-native-sources-yvXrIe，输出/tmp/moss-r49-comparison.json为空，stderr/tmp/moss-r49-comparison.err为NATIVE_SOURCE_COMPARISON_FAILED、exit1。随后错误地尝试JSON.parse空文件导致Unexpected end of JSON input；这是报告读取错误，不是第二次归档核对或成功结果，保留失败。
- /tmp/moss-r49-diagnostic.log定位static_vcruntime@3.0.0的source membership differs；/tmp/moss-r49-cache-findings.json覆盖全部244包，243包9842文件匹配，1包不匹配。初步称缺少README.md，随后更精确诊断为大小写碰撞，不是内容损坏。
- /tmp/moss-r49-case-collision.json：归档同时含static_vcruntime-3.0.0/README.md和Readme.md，各2498字节，SHA256均45b9cf6dfd289cf7da6aa64fdc7a152c52cd779af7fa9fb0a1a5d5469bbaa9c2。当前macOS缓存中两路径同inode、两个访问都匹配字节，但目录只有Readme.md。因此归档两个独立名字未在缓存保留。工具拒绝宣称完整成员一致，没有大小写折叠豁免、没有自动修补/重新解包/删除缓存。完整归档仍保存两个成员。
- 增加大小写碰撞回归，兼容大小写敏感系统的缺路径及当前系统成员集合不等；test-helpers/native-source-comparison.py共7项，Node包装测试让npm test覆盖实际Python gzip/tar/文件系统行为，无第三方Python依赖。最终专项/tmp/moss-r49-related2.log8/8通过、1353.444875ms。

本阶段实际验收结论：检查工具拒绝不匹配的行为已验证；全部缓存对应性未通过。解除条件是后续构建使用能保留两个文件名的隔离源码环境并核对实际输入，或制定有来源、可审查的构建输入差异处理方案；不修改共享缓存、不将相同内容作为独立成员保留的替代证明。现有16轮材料/hash通过结论不被此次缓存发现推翻，但不能用于宣称最终构建对应。

## 完整范围

11个objc2全文缺项/Apple SDK/产品整体许可、MPL源码通知修改最终分发、发布者信任更新签名公证release、旧配置加密历史迁移回滚生产单消费者、长期稳定功耗异常I/O退出与历史恢复/WAL/播放/ENOENT、真实聊天唤醒连续ASR播报恢复监听右Ctrl写入复制Esc权限焦点互斥剪贴板、B1–B8参考动效历史设置项目Codex默认Beam原交接微信受限浏览器语音、托盘穿透多DPI/Spaces睡眠、付款页面手机实收、macOS授权正式安装回滚Windows构建打包真机验收仍有未完成项。T1未整体验收、完整新版未交付、未安装，release关闭。本批不改Rust运行路径，不重跑原生构建/GUI/安装。

- 补充核验失误：归档244份hash核对通过后，临时诊断脚本对sources.json硬编码了无来源的预期hash，触发AssertionError（实际9f75cb585e0a3bd4524625b219aac98bb91839061d229a951dbc9a309f13bde5）。该预期值错误，不能据此声称清单发生变化或未变化；改为仅记录当前hash及244归档与清单匹配，不伪造历史清单hash比较证据。见/tmp/moss-r49-preserved2.log。工具实现未使用该错误hash。

- 最终验证：完整/tmp/moss-r49-full.log1261/1261通过、0失败/取消/跳过、94419.980292ms；专项含文档/tmp/moss-r49-docs.log121/121通过、1573.745958ms。实际全量缓存对应性仍未通过，自动测试通过仅验证拒绝差异等工具行为，不代表发行或历史故障修复。
