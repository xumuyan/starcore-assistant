# SC-20261205-005：缺失历史密钥拒绝替换

## 范围与实现

此前 LocalVault 缺 master.key 时仅检查 credentials.bin/preferences.bin，不检查已加密历史库；空 sealed_messages 表也会生成替代钥匙。现在在生成前检查固定 conversations.sqlite 与 -wal/-shm/-journal；任何残留（包括悬空链接）都拒绝，不自动恢复、不删除、不创建新钥匙。

主库不存在允许新用户初始化；主库存在仅允许已知明文 messages 表形状，兼容旧明文迁移。readOnly/query_only/trusted_schema=OFF，只读schema、不读聊天行；文件必须为非链接普通非空文件且≤64 MiB，sqlite_master LIMIT 4，拒绝sealed_messages、未知对象、视图、触发器或不同列类型。本轮只检查临时合成夹具，没有读取生产数据。

预检数据库在钥匙生成前关闭一次，close失败通过 InitializationCleanupError 传播，不能将失败当作允许创建。成功已有key的路径不进入此预检；已有加密数据格式、正常迁移、配置与网络行为不变。

## 实际测试

- 新测试先行10项：9失败、1通过，85.403834ms/exit1，旧明文迁移通过、9个缺钥拒绝断言失败；不是历史事故根因证明。
- 初相关32/32、212.479125ms/0；最终相关76/76、338.822834ms/0。
- 临时真实加密DB分别含记录/空表，删除临时key后拒绝，两次构造均无替代key、库字节与目录项不变；恢复原临时key后准确读回。
- 伪造的孤立wal/shm/journal、未知/空/损坏/链接数据库、混合sealed表、view、错误列类型、trigger均拒绝且不改库字节；不是实际断电或有效WAL恢复测试。
- 旧明文真实SQLite仍自动迁移；现有key路径兼容。故障关闭测试先真实close再throw undefined，仅验证一次清理及失败传播，不证明不确定原生句柄释放。
- 原始证据 /private/tmp/moss-r117-{red,related,related-final}.log/.exit。后续build/WebView/全量/文档结果另记，不预填。

## 限制及完整目标

这是缺钥初始化的保守拒绝，不是生产迁移验收、数据恢复或密钥备份策略。readOnly SQLite可能解析整个schema，不是CPU/RSS硬限制；64 MiB是文件读前限制，不代表总资源上限。预检不是快照，stat/open及检查/创建间仍有同账户并发竞态；不替代生产单消费者锁。只覆盖固定历史DB及SQLite残留，不扫描任意备份或独立sealed文件；无DB但只有其他历史密文副本的缺钥场景仍待处理。未知或超限旧库须显式检查，不能盲目生成key。没有猜测、重建或上传密钥。

T1未整体验收，完整新版未交付、未安装；audio: false、codex: false、bundled runtime not available仍存在。T0–T4/B1–B8完整范围不变：真实语音与听写/供应商/Codex原聊天/微信付款手机实收、完整历史设置/生产加密迁移备份回滚/单消费者、视觉焦点穿透/多屏DPI/Spaces睡眠/键盘VoiceOver、长稳总资源/许可持久源码分发/签名公证更新信任/macOS安装与Windows独立真机仍未完成。原.local/未读，生产应用未动。

## 最终结果

- debug构建4.94s/exit0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0（r117-build、webview）。不是物理交互或真实业务验收。
- 默认并发npm test1642/1642，134414.984041ms/exit0，0失败/取消/跳过/todo（r117-full）。仅一次全量，没有调整预算/并发。全量后仅更新文档/当前计划ID断言。
- 无原生代码变化，不重复115成功的Rust/mac检查；本批嵌入JS变更已经重建及实际WebView验证。未安装。
- live remote查询未自然返回；核实本轮12140→12141→12142→12144进程链后对所属git-remote-https发TERM，exit128，`git-remote-https died of signal 15`，后续comm检查无该四PID。不是网络根因证明或远端一致证据。116已成功push/独立remote记录保持有效的历史性质。
- 提交与普通push/独立remote另按实际输出核对，不预填。
