# SC-20261204-015 selectors 的官方 MPL 全文

2026-12-04 04:44:03 +08:00。起点48ffc0b4332312f1cc583e756e55c63742631a5e，跟踪干净仅原.local/。规则/计划/日志已读，仅根AGENTS适用；没有本任务probe/编译器/Git残留。上轮audit完整1245/1245、93533.202541ms已核实。本轮起始只读远端20秒ETIMEDOUT，不据此重推已成功提交，旧完整结果/构建/GUI/安装不重复。

## 适用证据和改动

selectors-0.38.0.crate缓存归档SHA256为8adfa1c298912827b8a28b223b3b874357397ae706e6190acd9bf28cee99114d，与仓库Cargo.lock checksum一致。只读tar固定成员selectors-0.38.0/lib.rs，5秒/1MiB上限，归档成员与已解包缓存原字节一致。文件开头明确指定Mozilla Public License v2.0，并给出https://mozilla.org/MPL/2.0/；这是全文适用依据，不为该包套用其他目录许可。

官方HTTPS https://www.mozilla.org/media/MPL/2.0/index.txt 返回完整文本16726字节，SHA256 3f3d9e0024b1921b067d6f7f88deb4a60cbe7a78e76c64e3f1d7fc3b779b9d04，含Exhibit A/B，原字节保存为licenses/native-supplements/mozilla-MPL-2.0.txt。请求20秒，禁止重定向，收到后检查100000字节限；此次取证请求本身不是通用有界下载工具，没有声称流式分配上限或后续网络策略。来源日志/tmp/moss-r47-source.log。无私人数据上传/凭据/缓存改写。

离线collector允许一个精确限制的authority分支：仅selectors@0.38.0、MPL-2.0、固定Mozilla URL和固定全文SHA256，仍校验repository/VCS revision/path；记录声明所在lib.rs的整文件SHA256及精确首段，严格UTF8/大小/描述符规则不变。读取时源码变化/声明不一致、改地址/替换全文/虚构上游blob、路径逃逸/链接等拒绝。不执行URL或在线抓取，不导出整份源码，只保留许可声明与摘要；材料authority与Git blob路径分开表示。

此次归档与锁文件核对是只读验收证据，不是新增每次collector自动验证全部crate归档，也不是发布者签名。所有本地metadata/VCS、其他缓存许可文本来源限制继续。Mozilla官方全文取得不代表MPL源码提供、保留通知、修改说明、最终产品分发等义务已履行；输出obligations明确MPL-source-availability-notices-and-distribution-review-pending，整体complete:false保持。未选择objc2许可替代方案、未编造版权，11项仍缺全文。

## 实际验证

- /tmp/moss-r47-related.log：16/16、148.925834ms。新用例以合成源码验证固定MPL材料、声明/整文件hash变化、非官方authority、自造文本及同步改manifest摘要仍拒绝、虚构blob、路径/符号链接/空文件、版本漂移/不同许可不得继承。前两轮相关用例一并通过。
- /tmp/moss-r47-inventory.log：变化后新产物/private/tmp/moss-native-licenses-VMRLnI，旧产物未覆盖。244依赖/419本地文件成员/15上游材料引用/170去重文本，缺全文12降11，均objc2系列。selectors为text-collected-review-required，不是法律审查完成。
- /tmp/moss-r47-artifact.log：所有输出文本hash/长度/0600、目录0700、锁文件摘要匹配，selectors全文与此次官方取得字节及声明源文件hash一致，obligations保留pending，complete:false。
- 本批仅离线许可工具/材料/测试文档，未改Rust或应用运行路径。没有重复原生构建、GUI、自检或安装；实际验收仅许可材料与离线输出，非发行/真实业务验收。

## 完整目标继续

T1未整体验收、完整新版未交付、未安装；release关闭。11缺全文及objc2 Apple SDK审查、完整npm/Node/Rust/native/系统许可与MPL源码/通知/最终包分发、正式发布者信任更新签名公证、旧配置加密历史迁移回滚生产单消费者长期功耗异常I/O退出残留历史恢复/WAL/播放/ENOENT、真实聊天唤醒连续ASR播报恢复监听右Ctrl写入复制Esc权限焦点互斥、B1–B8历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页手机实收焦点、macOS授权正式安装回滚与Windows构建打包真机验收全部保留。不恢复取消面板，不用本批回归宣称历史问题修复。

- 最终验证：完整/tmp/moss-r47-full.log1251/1251通过，0失败/取消/跳过、93871.184917ms；专项含文档127/127、664.101416ms。最大行authenticate2519/complete11043ms，worker online90/receipt7939/exit7971ms；sqlite50012/1116ms、crypto250000/1510ms、yield906/3295ms，不宣称历史间歇根因修复。
