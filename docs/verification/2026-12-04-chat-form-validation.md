# 新壳会话联网设置校验（SC-20261204-073）

北京时间：2026-12-04 22:19:37 +08:00读取专项/构建/WebView结果。

第108轮从8659201728832e0ab89b1e03eaa6c96a3043c74a继续，跟踪干净，仅原.local/未读取。直接读取107原相关11/11、935.5505ms/0，完整1560/1560、164237.047875ms/0，最终docs169/169、830.867125ms/0；旧成功操作不重跑。107最终原push/独立远端查询8659201成功已保留；本轮初始live查询低速10s超时128，不否定旧确认，也不声称新live查询成功。

## 问题与修改

原controller.configure未做本地有效性检查，无效输入会进入invoke，原生拒绝后控制器进入error；UI只要求非空key，空模型/含空格key可触发这一问题。原实现负向测试1失败（2 !== 1），表明多了一次不应发生的IPC；这是模拟原生拒绝，不是原生进程崩溃。

抽出既有纯validChatOptions到desktop/chat-configuration.mjs，sidecar保留同名导出及原规则；前端controller调用前拒绝无效配置。UI启用按钮与该规则一致，模型aria-invalid和中文格式提示，不自动修剪/保存密钥，避免悄悄改变凭据。底层Rust/sidecar仍独立校验，不把UI当安全边界。

关闭联网不被模型草稿阻挡：模型有效则照旧发送，无效时仅关闭命令使用已有默认gpt-6-astra，用户草稿保留，密钥清空。关闭成功会将服务当前模型配置设为该默认值，但没有网络请求；再次启用仍须有效草稿与显式密钥。不会保存真实配置、不启用新能力、不开启语音/Codex/提醒。

## 已验证

- 原实现红测：1/1失败，2.504959ms（r108-repro），原始退出码1保留。
- 相关41/41、380.218292ms/0（r108-related）：无效配置不发IPC、不退休会话，之后合法启用/关闭仍可用；空/空格/换行/非ASCII/长度边界/额外字段/关闭密钥规则；配置drain及request-controller和原验证测试。
- 新debug构建exit0，Rust6.66s（r108-build），因前端/嵌入源变化而重建；无Swift/Rust源码修改，不重复旧native构建。
- 实际WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS/exit0（r108-webview）。新增启用后输入bad model，检查aria-invalid与无自动新completion、启用禁用；实际关闭按钮成功且最终network关闭，随后恢复合法草稿；合成凭据启用本身不联网，所有文字在关闭后发送。
- 本批完整回归及最终文档结果另记。

没有供应商真实聊天或物理键盘/VoiceOver验收，DOM自检不能替代这些；完整设置、持久化、真实权限/业务还未接通。前端校验不是防恶意getter/proxy边界；传入controller的是UI构造的普通值对象，原生仍拒绝不合法序列化请求。

完整T0–T4/B1–B8范围保留：参考视觉、焦点穿透、多屏/DPI、Spaces睡眠生命周期；生产单消费者、真实加密配置历史迁移、备份回滚；真实唤醒连续对话声音字幕右Ctrl听写、安全跨应用写入与权限；历史设置、Codex原聊天交接、默认Beam、受限浏览器、微信付款手机实收；历史失败因果、总资源永久阻塞断电；完整许可证持久源码分发、产物来源、签名公证更新信任、macOS安装与Windows独立验收。audio: false、codex: false、bundled runtime not available仍存在。T1未整体验收，完整新版未交付、未安装。

证据文件/private/tmp/moss-r108-{repro,related,build,webview}.log/.exit。不提交合成密钥以外的凭据或原始载荷。没有goal_verdict调用或登记。


## 第108轮首批完整结果

完整默认并发1564项/1563通过/1失败，136681.167542ms/exit1（r108-full），无取消跳过。test/rust-fish.test.mjs cancel during synthesis drops the result silently and frees the assistant 启动共享rust-host/target/debug/moss-host出现ENOENT，23.202417ms；没有unlink/relink时间线，不声称具体Cargo因果。聊天设置相关41/41、debug6.66s和两轮WebView通过，不能覆盖完整失败。原文档170/170、692.703125ms/0。本批保存为未验收实现检查点；随后独立批次修复Fish构建/子进程归属，不把无关实现混入本提交。完整新版仍未交付、未安装。


后续独立SC074修复Fish测试套件构建/子进程归属后，包含本设置实现的完整默认并发回归1566/1566、225693.259417ms/exit0。原SC073失败保留，不代表原ENOENT原因已证明，也不等于完整产品验收。详见2026-12-04-fish-suite-ownership.md。
