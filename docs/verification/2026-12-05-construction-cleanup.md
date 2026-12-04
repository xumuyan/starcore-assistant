# SC-20261205-004：构造失败的数据库所有权

## 修改边界

ConversationMemory 在 DatabaseSync 返回后负责初始化期间的数据库；AssistantService 在 memory 赋值后负责 context/请求迁移期间的数据库。成功返回才转交调用者。失败先退休引用再尝试一次 close，成功清理重抛原错误（包括 undefined）；失败清理使用 InitializationCleanupError / AggregateError 同时保留 primary、cleanup、cause，不重试不掩盖。

隔离适配器对外 startup 仍是固定错误，不发内部详情；识别上述构造清理失败并保留到 close 拒绝，避免未获赋值的 service 被当作已成功释放。phase closed 不代表物理释放成功。

不删除目录/密钥/历史，不回滚已提交的初始化或迁移。SQLite 构造函数自身抛错前的内部句柄由 Node 负责，本批仅覆盖成功取得数据库后的所有权。密钥、字符串物理清零、同步清理硬时限及永不结束的后台工作仍未解决。

## 实际证据

- 新测试先运行8项：7失败、1通过，146.801917ms/exit1；缺少close与缺少聚合错误均有断言失败，非历史故障归因。
- 初修相关56/56、350.605542ms/0；增加真实错误schema及adapter检查后58/58、310.866042ms/0。
- 补充清理失败跨构造/适配器传播后最终相关59/59、311.96925ms/0。
- 测试覆盖schema/protectLegacy/context三阶段×清理成功/失败、undefined、服务不二次清理、成功构造/加密重开、真实畸形metadata表、适配器固定错误/稳定close拒绝。实际临时SQLite关闭后prepare拒绝。故障close使用“先真实close再抛错”，不是不确定原生句柄释放的证明。
- 初版debug 4.53s/0及两轮实际合成WebView PASS/0；最后的错误传播接线后需要重建与重验，下方另记最终结果。
- 115的已成功测试/构建未重复；本轮live remote查询exit0，精确ef7d01b67be8ca01d1d1c96315a35a003216aad7，与当前HEAD相同。非沿用历史远端结果。

原始记录在 /private/tmp/moss-r116-{red,related,related-final,related-complete,build,webview}.log/.exit。

## 完整目标不变

T1未整体验收，完整新版未交付、未安装。audio: false、codex: false、bundled runtime not available保留；不能删除发布拒绝来代替签名信任。T0–T4、B1–B8全部保留：真实语音/跨应用听写/供应商/Codex原聊天/微信手机付款、完整历史设置/生产迁移备份回滚/单消费者、视觉键盘VoiceOver/焦点穿透/多屏DPI/Spaces睡眠、总资源与长稳、许可源码持久分发/签名公证更新信任/macOS安装回滚/Windows独立真机仍待验收。本批不读取生产配置或原.local/。

## 最终验证

- 最终debug 4.74s/exit0；最终实际合成WebView两轮start/service/ping/stop，T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0（r116-build-final、webview-final）。不是物理键盘、VoiceOver或真实供应商验收。
- 默认并发 npm test：1624/1624，140358.950792ms/exit0，0失败/取消/跳过/todo（r116-full）。本轮仅一次全量；没有放宽预算或并发。115首次全量的两个故障原因仍未知。
- 无Swift/Rust原生源码修改，沿用115的Rust73/73和mac APP_BUILT/RUST_HOST_READY/0；嵌入sidecar改变已经本轮重建及WebView验证。未安装。
- 最终文档当前Change-ID更新后另运行文档检查及git diff --check；push/独立remote以实际结果为准，不预填成功。
