# 隔离会话分批历史搜索（SC-20261204-075）

北京时间：2026-12-04 22:45:42 +08:00读取专项/Rust/debug/WebView结果。第109轮。

## 起点与范围

HEAD 02efb6d92f95ce9261b1f319e7743e0d0ebbb4d3，跟踪干净，仅原.local/未读取。直接读取108原始日志：41/41、380.218292ms/0；Fish19/19、63937.47325ms/0；完整1566/1566、225693.259417ms/0；最终docs171/171、733.450625ms/0。原最终push8659201..02efb6d成功，独立远端02efb6d/0；本轮live查询也确认相同完整哈希/0（r109-remote-initial）。SC073/074线上发布已确认，先前网络失败为历史状态。不重复上轮未变成功测试。

## 实现

只为当前显式打开的隔离会话新增关键词搜索，不自动查询/继续，不启用联网或读取生产数据。query可选扩展原history命令，无query仍走旧四条分页路径。关键词最长200 UTF-16单位，禁止C0/DEL控制字符，不自动trim，不做正则/SQL LIKE；JavaScript toLowerCase字面子串匹配，不是语言学全文检索或Unicode规范化。

searchHistory逐条先SELECT id,length(data)检查，单条密文≤262144字节，累计≤1048576字节、≤64条；至多4个匹配，整个内容判匹配而非只查预览，UI仍每条1000码点预览。无明文索引或多页缓存；不改变旧ConversationMemory.page行为。超大/无效密文/角色内容错误拒绝，不悄悄跳过。

达到预算返回最后扫描id作为下一游标，允许零匹配仍继续；确实无行才next=null，满批可能多一次空页，不假装精确总数。未扫描超预算行不会跨过。搜索结果携带query，Rust/JS校验稀疏游标正值/严格变小/不跳过返回消息；非history不允许query。事件按既有request/revision/DOM提交ACK流转，不新增主动事件或队列。

UI新增显式搜索按钮/输入与格式说明，已提交query显示在结果旁；更早/返回较新沿用结果query而非输入草稿；query改变时清空64步游标返回路径，恢复清空草稿和路径，读取最新恢复普通浏览。失败保留已有页与错误提示；本批未找到与到底无匹配分别提示。

build.rs补共享history-query.mjs和先前chat-configuration.mjs输入跟踪，避免只改共享模块时嵌入sidecar不重建。

## 已验证

- 首次相关38项/37通过/1失败、465.243917ms/exit1：修改旧UI结构断言时单引号未转义导致测试文件SyntaxError，未运行该文件；保留r109-related，修复断言引号后再测，不放宽断言。
- 最终相关45/45、699.38225ms/exit0（r109-related-final）：真实临时加密SQLite64条稀疏匹配、1MiB/四结果/续页不遗漏、超大损坏拒绝、查询与稀疏游标边界、查询切换返回栈、真实service/request/ACK/空结果、controller本地拒绝；原history/controller/session测试通过。
- Rust实际测试70/70、5.12s/exit0（r109-rust，node desktop/check-sidecar.mjs），含新增query长度/控制字符、稀疏空页、前向游标及混合字段拒绝。不是设备音频验收。
- npm run build:desktop:check成功，Rust57.70s/exit0（r109-build）。
- 实际两轮WebView start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED及T1_WEBVIEW_CHECK PASS/0（r109-webview）：输入SYNTHETIC WebView request命中合成文字，另查无匹配，结果query/空页/新revision确认，返回最新去掉query；此后恢复源检查不变。没有物理键盘、VoiceOver、paint或真人阅读验收。
- 原生构建、完整回归、最终文档结果另记；测试仅临时合成数据，不提交载荷/凭据。

## 限制

扫描量边界不是硬时限/总RSS上限；SQLite单次I/O、解密、JSON和小写转换同步，本批中途不能取消，取消可在开始前或结果后抑制呈现，不代表回滚。1MiB只算读取密文，不算SQLite内部缓存、字符串临时分配、OS页缓存。没有固定数据库快照，重新返回页可能受新增记录影响。加密临时字符串未保证物理清零；既有页预览截断、查询命中可位于截断后，未新增完整正文查看。读操作不持久化关键词；渲染器内当前关键词可见，不把它放入诊断日志。

完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces/睡眠生命周期；生产单消费者、真实配置加密历史迁移、备份回滚；真实唤醒连续对话声音字幕、右Ctrl听写与跨应用安全写入；完整历史设置、真实供应商聊天、Codex原聊天交接、默认Beam、受限浏览器、微信付款手机实收；历史失败因果、总资源永久阻塞与断电恢复；许可持久源码分发、来源、签名公证更新信任、macOS安装及Windows独立验收。audio: false、codex: false、bundled runtime not available仍存在。T1未整体验收，完整新版未交付、未安装。

未安装替换现用应用，未读.local/或真实运行数据。无goal_verdict调用/登记，不编造工具ID。证据/private/tmp/moss-r109-*.log/.exit，线上状态以提交后独立查询为准。


### SC075 第110轮中断续接

北京时间：2026-12-04 23:25:12 +08:00读取结果。第109轮完整默认并发回归已自然结束1573/1573、141006.340833ms/exit0，无失败/取消/跳过；npm run build:mac:check已完成APP_BUILT、RUST_HOST_READY/exit0（r109-mac），仅dist构建签名，没有安装替换~/Applications/MuYan.app。初始docs172/172、670.0515ms/0。未重复这些成功操作。

复核发现：恢复副本recover按钮遗漏清空搜索草稿，之前“恢复清草稿”描述只覆盖普通restore，不代表两路均已做到；此前WebView未检查草稿清空，绿灯不能证明该项。第110轮补齐recover的setHistoryQuery，并新增两路结构断言；实际WebView在每次WAL/journal恢复前填入合成搜索草稿，恢复后要求输入为空。相关46/46、477.806667ms/0；变更前端后的debug5.62s/0，两轮实际WebView及T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r110-related/build/webview）。Rust源码和mac构建输入未再改，复用r109的70/70及mac构建成功，不重复。最终完整回归随后执行，不以1573代表修正后结果。

遗留限制与完整T0–T4/B1–B8未验收状态不变；未使用生产数据、未安装，无goal_verdict登记。对应本条所在提交：feat: [SC-20261204-075] add bounded isolated history search。


### SC075 最终组合回归

北京时间：2026-12-04 23:29:14 +08:00读取第110轮结果。修正后的默认并发npm test 1574/1574、180380.491709ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r110-full.log/.exit）。不以原1573替代本次结果，也不抹去首次测试SyntaxError失败。当前相关46/46、Rust70/70、debug/WebView及mac构建证据如上；最终文档更新后执行docs检查与git diff --check。未变成功验证不再执行。完整新版仍未交付/未安装/未整体验收。提交主题仍为feat: [SC-20261204-075] add bounded isolated history search，本条所在提交；普通push及独立远端核对在提交后执行，未预先记成功。
