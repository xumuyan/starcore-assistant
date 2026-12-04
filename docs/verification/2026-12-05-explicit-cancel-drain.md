# SC-20261205-007：显式取消的服务与请求归属

## 实现

adapter.cancel现在返回取消结算Promise，在调用service.cancel或访问thenable之前预留身份并立即观察拒绝。取消未结束时所有业务入口仍拒绝，即便原text已经结束；原工作与取消分别持有槽位。重复取消复用Promise；close复用正在进行或已失败的取消，避免重复调用，等待原工作与取消再清理DB。成功结算后释放取消槽，未来新工作仍可单独取消；失败保留first failure（含undefined），禁用网络/事件、phase failed，close最终拒绝。

request-session显式cancel及overflow都保留当前请求取消Promise，命令响应仍同步；current.cancelled立即抑制旧事件，但finish等待取消结算才发布终态。取消失败发布failed而非cancelled，close报告session close failed；内部错误不进wire。没有新增协议字段或放宽ACK、容量、身份检查。同步throw也被观察，不让取消命令在状态部分改变后抛出而未推进sequence。

## 实际证据

- 新3项先行3失败、134.109292ms/exit1；原路径放行readHistory、close重复cancel、request过早completion。
- 首次编辑脚本TypeError s.index is not a function，写文件前失败；确认无源码diff后修正indexOf再执行。误运行原实现相关61项58通过/3失败712.364333ms/1保留，不冒充新结果。
- 初实现漏掉request显式cancel调用点（只接了overflow），相关61项60通过/1失败727.364333ms/1；补齐后61/61、651.718292ms/0。
- 添加失败/重入/thenable/重复取消等最终68/68、709.575625ms/0，共10项新测试，原3000ms预算不变。临时真实SQLite，服务工作/取消使用受控Promise。
- 覆盖text先结束与cancel先结束、关闭等待、稳定身份、失败undefined/Error、同步throw/then getter/reject、request failed结论。相关包括既有close/adapter/request/config/chat drain。
- /private/tmp/moss-r119-{red,related,related-fixed,related-complete,related-final}.log/.exit；构建/实际WebView/完整结果后记，不预填。
- 开始90a7665跟踪干净，118原1667/构建/WebView成功记录已读未重跑。live remote-before 45s超时SIGTERM/ETIMEDOUT，无远端hash；不是线上一致证据，无残留操作重复安装。

## 限制与完整目标

当前AssistantService.cancel仍同步；这只确立adapter显式取消与request的未来/替代异步服务归属，不证明真实麦克风/模型/播放/供应商/Codex资源释放。service内部configure/text调用this.cancel仍未改为全资源异步drain；不能把本批当全服务升级。未结束的取消继续占用，不设置超时假装完成；永不settle的工作/取消仍需产品退出策略。EventTarget异步抛错、abort前置回调异常、永久阻塞、进程总资源、原生不确定释放仍未验收。取消不是回滚，不撤销已持久化历史。

T0–T4/B1–B8完整范围不变，T1未整体验收，完整新版未交付、未安装；audio: false、codex: false、bundled runtime not available仍在。真实唤醒连续对话声音字幕右Ctrl听写、生产加密历史配置迁移备份回滚单消费者、完整历史设置/供应商/Codex原聊天/默认Beam/受限浏览器/微信付款手机实收、视觉焦点穿透多屏DPI/Spaces睡眠/键盘VoiceOver、长稳总资源断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立真机仍待验收。未读原.local/或生产配置，未安装，未成功登记goal_verdict。

## 最终验证

- debug7.80s/exit0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/exit0（r119-build、webview）。不是物理键盘/声音或真实供应商验收。
- 默认并发npm test1678/1678、188649.39425ms/exit0，0失败/取消/跳过/todo（r119-full）；一次全量，无预算/并发放宽。全量后仅文档/当前计划ID断言更新。
- 无原生Swift/Rust修改，复用115原生成功记录；本轮嵌入JS已重建及实际WebView验证。未安装。
- 提交前文档、普通push及独立remote另按真实输出，不预填线上成功。remote-before超时后comm检查无git-remote-https匹配，不等于全系统无残留保证。
