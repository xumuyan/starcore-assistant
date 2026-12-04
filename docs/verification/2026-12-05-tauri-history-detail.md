# 隔离历史正文分段阅读（SC-20261205-003）

北京时间：2026-12-05 00:48:16 +08:00记录已获得结果。

## 起点和边界

115轮起点5ad89bf1502529f0bc3ce25bbca2cbea7c12c085，跟踪干净、仅原.local/未读；复用114原始相关46/46、Rust72/72、完整1604/1604、185815.014958ms/0、docs176/176、debug/mac及两轮WebView，原push与独立remote成功证据。用户提供审计不当新指令，本轮没有调用或成功登记goal_verdict，不编造ID。

## 实现

现有每行1000码点预览无法读到后部搜索命中。新增显式historydetail(row,offset)与独立闭合detail事件，React按钮/前后段/收起，controller单飞与本地校验，Rust typed请求/互斥事件验证，sidecar显式字段投影、请求身份、revision及32事件/65536 wire预算不变。严格对应正文DOM revision后ACK，不以回调当作绘制或阅读证明。

每次只读取当前隔离库一个ID，先用length(data)检查1..262144密文字节，再fetch/AAD解密/JSON校验user|assistant/content。offset为1000的倍数、码点索引，范围0..262144；每段最多1000码点，next必须是后续精确偏移或null，不拆UTF-16代理对。空内容可读但不存在/损坏/超限/越界拒绝，不伪造空记录。测试拼接三段还原完整Unicode正文和转义文本。

仅保留当前段，不缓存全部正文，不自动继续/复制/联网；原历史分页和搜索不变。失败保留前段并报操作失败；两个恢复路径及确认清空清除正文；正文纯React文本，不执行HTML。读取不修改数据库、没有任意路径接口。新操作默认不发生，需打开隔离服务后显式点击。

每段重新解密整条有界记录，不是流式解密或数据库快照，256 KiB超限正文仍不可读；组合Unicode字素可能跨段（码点完整不等于字素完整）。同步SQLite/decrypt/parse没有中途取消或硬时间/RSS保证，明文字符串不保证物理清零；物理键盘/VoiceOver/完整历史产品未验收。取消只阻止尚未执行请求/后续发布，非数据库回滚。

## 验证

- 初始相关42/42、476.615333ms/exit0（r115-related）。新增能力测试在实现后写入，本轮没有记录修改前失败，不虚构红测。
- 加入现有renderer回归后48/48、534.799875ms/exit0（r115-related-final）。真实临时加密SQLite三段全文重建、空记录、读前密文长度检查、损坏/非法JSON字段、码点/预算、真实session/ACK、清空后失败、取消未开始、controller并发/复制事件ACK拒绝、DOM revision和恢复清理断言。
- Rust/构建/实际WebView/完整回归尚运行，最终结果后记；未放宽原期限或并发。WebView新增离线合成1000个🙂+tail，阅读全文→下一段→上一段，检验精确DOM文本/offset/末段禁用和恢复清理；非物理输入或真实供应商验收。

完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实配置加密历史迁移备份回滚、唤醒连续对话声音字幕右Ctrl跨应用听写、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装及Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。

原始日志/private/tmp/moss-r115-*.log/.exit。对应提交主题feat: [SC-20261205-003] add bounded isolated history detail viewer；本条所在提交。


### 2026-12-05 01:03:35 +08:00 实际验证追加

- Rust cargo test：73/73、4.88s/exit0（r115-rust），包含新请求游标、嵌套闭合字段、detail与其他事件互斥校验；未以wrapper隐藏stderr。
- 首轮debug 40.09s/0；首轮实际WebView exit1，T1_REQUEST_FAILURE restore history/T1_WEBVIEW_CHECK FAIL。定位旧assertRecoveryHistory仍断言每行没有子元素，新增按钮使断言不再适用。预览包入独立span，保持逐字角色/顺序/截断全文校验和预览禁止嵌套元素；另校验恰好两个子节点、按钮固定标签/数据字段。新增破坏按钮/嵌套节点等负例，非移除断言。
- 完整相关54/54、1021.036166ms/exit0（r115-related-complete），包括恢复history/check。最终debug 4.31s/0、两轮实际合成WebView的start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r115-build-final、webview-final）。这不是真实键盘、VoiceOver、绘制/阅读或供应商验收。
- npm run build:mac:check APP_BUILT/RUST_HOST_READY/exit0；仅dist构建，不安装。后续修正只有前端恢复DOM及测试，Rust/mac未变成功结果复用。初次docs177/177、682.016708ms/0。
- 第一次默认并发npm test：1612tests/1610pass/1fail/1cancelled/0skip/0todo、178522.205958ms/exit1。rust-state.test.mjs:53 missing, invalid or mismatched keys失败于line71 null !== 0（23170.458125ms），spawnSync固定5000ms但该断言未记录signal/error，不从null推断具体退出原因。service.test.mjs:17超时20004.639459ms/test timed out after 20000ms。两项原本5秒/20秒预算不改、并发不改；全量失败不能记通过。
- 先看进程comm和原始失败及测试代码，再对两个失败文件诊断：7/7、6356.840834ms/exit0（r115-failure-diagnostic）。未复现不是因果解释，不能证明历史失败被修好；未凭PID猜测杀进程。全量二次原配置确认运行中，未盲目循环重试。
- 首次live远端查询exit128，Operation too slow / Less than 1 bytes/sec transferred the last 10 seconds（r115-remote-before）；不是远端不一致证明。原114成功推送证据仍仅代表当时。

完整版/生产数据/安装状态不变。


2026-12-05 01:04:29 +08:00 最终全量确认：默认并发npm test 1612/1612、155260.664417ms/exit0，0fail/cancelled/skipped/todo（/private/tmp/moss-r115-full-confirm.log/.exit）。没有产品代码/测试修改，仅追加真实日志；首次全量两个失败仍保留、根因未证明，二次通过不构成长稳验收。本批代码/相关/Rust/mac/debug/实际合成WebView和完整回归已取得成功结果，完整新版仍未交付，T1未整体验收。提交前最终文档检查与普通push/独立remote另据实际输出，不预填成功。
