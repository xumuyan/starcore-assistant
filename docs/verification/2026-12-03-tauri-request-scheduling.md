# SC-20261203-007 隐藏页面请求调度与同步DOM提交

## 范围与当前结论

去掉业务轮询对隐藏WebView定时器的依赖，同时把单次服务快照同步提交到React DOM。保留真实DOM提交后原始事件ACK、单IPC、取消/drain、默认关闭及隔离数据边界；未安装、未更改旧配置权限数据。完整新版未交付，T1未整体验收。两次最终实际两轮WebView通过（一次与完整回归并行），不足以证明所有历史超时根治或完成物理/在线/性能验收。

## 诊断证据及失败

- 初始工作区已跟踪文件无改动，成功ps无探针/编译器/推送残留，原.local/不动；没有重复推送已核对的e5be571。
- 临时原生最多128条固定字段跟踪，只包含命令类别/enter-ok-error/是否活动/队列计数/是否事件。第一轮全部完成，第二轮关闭联网配置后的poll已返回事件，但随后未见ACK，原20秒TIMEOUT。不是Node握手卡死证据。
- 增加固定published/committed诊断，两轮自检第二轮FAIL，128条上限到达，不能判断上限之后动作。提升到256条并加入仅失败报告的0..12等待序号后，第二轮配置已取得原生成功回执但没有下一次poll，TIMEOUT；没有序号不能证明未进入业务检查。原生ok不是WebView已收取回执；published诊断也不等于paint。
- 这些诊断仍无法唯一归因所有历史失败。临时追踪全部恢复，包括生成的sidecar_check_trace权限文件，不扩展正式IPC/ACL，不保留业务正文或凭据。
- 只把50ms轮询节流迁到原生后，实际两轮PASS；随后与完整JS/Rust/Mac检查并行时第一轮ping后FAIL。保留此失败，不以单独PASS认定解决。

## 实现

request-scheduler以可失效微任务调度下一次请求；控制器仍只允许一个IPC，精确waiting事件未ACK前不poll，dispose/新命令令旧微任务失效。Rust仅Poll在spawn_blocking工作线程等待50ms，等待发生在取得Bridge锁之前，不持锁阻塞stop，不对text/history/configure/ack/cancel增加节流。原3秒协议/500ms停止/4秒DOM/20秒原生/30秒runner均未放宽。

RequestControls在同一个flushSync中更新快照、历史、网络状态、消息，使其在本次IPC回调任务中提交，不依赖后续React调度任务。匹配DOM revision的layout effect仍是唯一ACK入口；上一批ackIntent保护同步重入，不预先ACK，不把DOM提交当作绘制/用户阅读。普通设置交互、视觉布局、权限和生产服务未改。

## 验证

- 冻结全局setTimeout的隔离对照：旧控制器仅open/text，新控制器open/text/poll；说明定时器冻结时的新路径可推进，不是物理WebView冻结的直接证明。
- 新调度器测试覆盖无需timer tick、取消微任务、单IPC、dispose后不发布；结构检查确认整快照同步提交和历史DOM守卫不变；Rust测试确认仅Poll50ms、原3秒协议不变。
- 最终相关25/25、Rust49/49；同步DOM提交前完整1042/1042，提交后完整1043/1043；Tauri debug构建、Mac非安装构建RUST_HOST_READY/APP_BUILT通过。文档检查后的最终数量见日志。
- 组合实现实际两轮start/service/ping/配置启用后关闭/空历史/离线文字/历史/取消/再提交/stop PASS；与完整回归并行的另一次两轮也PASS。合成密钥在发送文字前已关闭，未产生真实网关请求。失败和成功分别保留，禁止据此声称间歇问题全部根治。

## 继续推进完整目标

会话保留恢复、旧配置与加密数据兼容迁移回滚、生产单消费者、真实服务商/模型在线及真人体验、唤醒/连续语音/右Ctrl听写/插入复制回退、项目/Codex原聊天交接/微信提醒、默认Beam完成弹框/HTTP与HTTPS浏览器语音操作、参考动效/焦点穿透/多屏DPI/性能睡眠与生命周期完整矩阵、可信运行时及macOS正式分发、Windows构建打包真机验收均未完成。还需更广的实际稳定性证据，完整目标不缩减。
