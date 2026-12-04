# SC-20261205-006：缺钥备份元数据预检

## 范围

SC-20261205-005仅覆盖SQLite及credentials/preferences存在性，缺钥且只剩legacy加密副本时仍生成替代key。本批在LocalVault创建新key前检查固定history/settings的.json.sealed/.json.sealed.tmp，以及backups树中的.sealed/.sealed.tmp；credentials.bin/preferences.bin改用lstat，悬空链接也视为存在。检测后保留原字节、不生成key、不自动修复/删除/恢复。已有有效key绕过缺钥预检；已知明文迁移兼容不变。

备份遍历仅元数据，不读文件内容、不解密、不过链接；固定backups根为深度0，最多16层嵌套，最多1024个总目录项；opendirSync bufferSize=1逐项读取，未知节点/消失/错误/超限拒绝。打开目录在成功、提前拒绝、异常时均finally关闭一次；关闭失败用InitializationCleanupError保留read/cleanup，阻止生成key，沿用适配器的清理失败传播。多层目录逐层关闭，不重试。

## 实际证据

- 新19项先行：16失败、3通过，334.874417ms/exit1；未实现拒绝与目录清理断言失败。
- 初相关95/95、577.613708ms/0；补充read失败、双失败、目标链接、已有key绕过、嵌套清理后最终100/100、577.487041ms/0。共24项新测试。
- 七种路径使用真实临时AES-GCM密文，移除临时key后拒绝且密文未变，恢复原临时key后正确解密；五种悬空链接拒绝；明文backup仍加密迁移；16/17层、1024/1025项边界；只读外部目标不遍历不改；nested拒绝关闭3个目录。
- close故障为先真实close再throw undefined，验证错误传播和一次尝试，不证明不确定原生句柄释放。没有生产数据、真实断电/备份恢复或并发写入验收。
- 原始证据 /private/tmp/moss-r118-{red,related,related-final}.log/.exit。构建/WebView/全量/文档后记，不预填通过。
- 开始HEAD bd2c8c0e0e684343739e52cb35c14d7e3f84f3df、跟踪干净。读取117原1642全量、构建/WebView成功及push128记录，没有重复成功操作。118 live remote-before exit128/Operation too slow（10秒低速），不是远端匹配或不匹配证据。用户提供独立审计是历史数据，不冒充本轮执行或成功验收登记。

## 限制与完整目标

这是固定本产品备份路径的缺钥保护，不扫描任意目录/外部备份/改名密文，不验证备份真实性。遇到同名普通文件也保守拒绝；超限树需显式审查，不能盲目删备份或创建key。stat/open间有同账户竞态，不是文件系统快照或生产单消费者锁；项数/深度界限不是IO时间/RSS硬上限，根目录chmod行为未改变。已知key路径原有protectLegacy递归没有因此获得同样界限。

完整T0–T4/B1–B8范围不变。audio: false、codex: false、bundled runtime not available仍在；T1未整体验收，完整新版未交付、未安装。真实语音/连续对话/声音字幕/右Ctrl听写、生产配置加密历史迁移备份回滚单消费者、完整历史设置/Codex原聊天/默认Beam/受限浏览器/微信付款手机实收、参考视觉焦点穿透多屏DPI/Spaces睡眠/键盘VoiceOver、长稳总资源断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立真机仍待验收。未读取原.local/或生产数据，未安装或替换生产应用。

## 最终验证

- debug构建6.58s/exit0（r118-build）；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0（r118-webview）。合成测试不代表真实键盘/VoiceOver/业务验收。
- 默认并发npm test1667/1667，139837.552042ms/exit0，0失败/取消/跳过/todo（r118-full）；本轮一次全量，无预算/并发放宽。全量后仅文档/当前计划ID断言更新。
- 未修改Swift/Rust原生代码，复用115成功Rust/mac结果；本轮嵌入JS已重新构建及实际WebView验证。未安装。
- 文档检查、提交、普通push与独立remote根据实际结果另报，不预填线上成功。
