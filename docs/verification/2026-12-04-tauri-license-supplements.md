# SC-20261204-014 精确版本上游许可材料

2026-12-04 04:31:33 +08:00。起点62a66f82b069ef37ffb57824b73662b902bc449c本地与远端一致，跟踪干净仅原.local/；规则/计划/日志已读，无适用嵌套规则或任务探针/编译器/Git残留。上一独立audit完整1238/1238、90728.325458ms日志已核对。不重推旧提交，不重复旧产物生成、构建、GUI或安装。

## 改动与真实边界

从原14缺项的本地Cargo metadata与.cargo_vcs_info.json取得对应repository/revision/path，公开GitHub HTTPS读取固定提交的tree/blob。保存4份原始材料及13包精确映射到licenses/native-supplements；Git tree根条目、blob类型/模式/身份、Git blob SHA1（含头）、SHA256/长度逐一匹配，不修改上游字节。全是公开许可材料，不上传私有数据，不使用生产凭据。

离线collector新增可选supplementRoot，CLI固定本仓库目录，不接受外部URL。版本不匹配不应用；版本匹配而repository/license/VCS revision/path不一致则拒绝。重复包、错误类型、链接/路径逃逸、未知材料类型、字节/hash/blob/长度不符均拒绝；沿用描述符无跟链有界读取、UTF8及32MiB总预算，新manifest128KiB/100包/每包10文件边界。额外材料使用upstreamMaterials，不假装是本地crate文件。license-text可消除缺文本状态但仍review-required；declaration-only不消除缺项。complete:false、release关闭保持。

GitHub HTTPS与固定tree/blob记录不是发布者签名或crate归档认证。本地metadata/VCS仍未独立认证。许可全文被收集不等于条件履行；所有最终产品许可选择、版权/NOTICE、MPL源码义务及Apple SDK相关审查仍需完成。此工具不会自动解释或打开objc2说明里的外部链接。

## 实际结果及保留失败

- /tmp/moss-r46-upstream.log：8组唯一上游repository/revision根tree成功取得；重复共用revision只取一次。
- /tmp/moss-r46-sources.log：objc2/stylo递归tree成功，随后raw.githubusercontent.com读取失败ECONNRESET，进程非零。检查已保存tree后仅改用GitHub blob接口获取未成功文件，不重做成功请求。
- /tmp/moss-r46-blobs.log：4blob成功，Git blob SHA1匹配。objc2 LICENSE.md只有声明/链接及Apple SDK说明，明确不是完整许可文本；stylo树只找到其他目录的许可，未张冠李戴给selectors。
- /tmp/moss-r46-related.log：11/11，150.629125ms；真实临时文件测试覆盖BSD补充、objc2仍缺失、版本/来源漂移、字节篡改、链接、重复manifest、blob错、路径逃逸、非法kind、双许可保留。随后收紧revision到小写十六进制，后续专项/完整回归验证最终实现。
- /tmp/moss-r46-inventory.log：变更后新产物/private/tmp/moss-native-licenses-3DRjTM；无覆盖旧产物。244依赖、419本地成员、14上游材料引用、169去重文本（说明也计入文本），原本14缺项降到12。两项补齐文本：alloc-stdlib@0.3.0、tauri-plugin@2.7.2；十一objc2家族仅declaration-only，selectors@0.38.0无完整文本。
- /tmp/moss-r46-artifact.log：逐个输出文本hash/长度/0600、目录0700、锁文件hash与当前一致；13映射的固定提交根tree条目/blob身份对应全部通过。资料定位与输出材料明确，不代表整个依赖图真实性。
- 本批没有改Rust或应用运行路径，未重复原生构建、GUI、安装；本批实际验收是离线补充材料及新清单，不是正式发行许可验收。

## 全范围未缩减

T1未整体验收、完整新版未交付、未安装。12缺完整文本及版权/许可/最终包分发、正式发布者信任更新签名公证、旧配置加密历史迁移回滚生产单消费者长期功耗异常I/O退出残留与历史恢复/WAL/播放/ENOENT、真实聊天唤醒连续ASR播报恢复监听右Ctrl写入复制Esc权限焦点互斥、B1–B8历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页手机实收焦点、macOS正式授权安装回滚与Windows构建打包真机验收继续全部保留。不恢复取消面板，不以新回归抹去历史失败。

- 最终验证：完整/tmp/moss-r46-full.log1245/1245通过，0失败/取消/跳过、92878.388834ms；最终实现专项含文档121/121、575.424792ms。最大行authenticate2991/complete10462ms，worker online188/receipt6886/exit6933ms；sqlite50012/1082ms、crypto250000/1251ms、yield880/2879ms。不据此宣称历史间歇问题修复。
