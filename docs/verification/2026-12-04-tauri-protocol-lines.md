# SC-20261204-045 协议测试完整行与UTF8观察

北京时间2026-12-04 16:04:48 +08:00记录。第80轮从84fcdea334a92c71dc300870b7fec7d147915a53开始，跟踪干净、原.local/不读不动；规则计划日志已读，desktop/test/test-helpers/docs/licenses无嵌套规则，初始相关进程无构建/push残留，不代表全系统无孤儿。直接核对第79轮related/full/docs原始日志与退出码23/1386/141均0，不重复成功操作；初次实时远端4aa876f。用户5组审计及脚本首轮两错误/登记拒绝为提供历史，不伪造新调用。

## 可复现的测试缺陷，不冒充历史超时根因

原test/desktop-service-protocol.test.mjs以output.includes('SESSION_READY 1 ')或JSON sequence前缀推进，下一步直接对尚未完整的行做正则/JSON解析；stdout Buffer每块隐式转字符串使跨块UTF8可能变成替换字符。管道data边界不保证是一条消息或一个字符。该问题可导致提早读取或错误内容断言，但不能据此解释第74轮protocol response missing，更不能概括所有超时为同一原因。

先新增与原累加/拆行行为等价的test-only提取helper，三项分块测试实际全部失败（3total/0pass/3fail/107.654167ms/exit1，moss-r80-repro.log/exit）；这不是历史失败重跑或原完整harness自然复现。修正为StringDecoder累积完整字符，lines仅返回换行终止的完整行，部分EOF尾不成为成功响应。StringDecoder不是严格UTF8协议验证器；本批不改变生产wire验证。每次waitFor仍原3秒、5ms轮询、5秒真实child看门狗，失败断言不放宽，默认并发不变。

SESSION_READY需整行UUID格式，JSON sequence从完整JSON行解析后精确数值匹配；后续ACK/事件身份断言保持。只有测试夹具改变，无运行协议、Rust、frontend或service逻辑变化。helper保留原测试输出累计行为，不宣称生产内存/输出上限改进；stderr记录未改。

## 验证

三项测试枚举session/含中文emoji JSON每个字节切分，前缀必须不产生完整行，bytewise多行/不完整EOF/UTF8尾后续补齐精确保留。首次修正专项19/19、3072.403ms、exit0；新增真实bundle字节级观察后20/20、2826.581792ms、exit0。真实Node进程服务写入合成中文emoji、加密history返回、逐事件ACK清空、EOF实际exit0；仅父侧将已收到stdout逐字节交给helper，不把它当成操作系统实际逐字节调度或物理业务验收。

旧84fcdea普通补推4aa876f..84fcdea/exit0；随后ls-remote实际低速10秒超时，精确远端确认仍待后记，不将push回执等同独立远端查询。新完整回归/最终文档后记。没有native/runtime变更，复用先前debug/WebView/mac成功，不重复构建。

## 全目标边界

第74轮11失败1取消、第76轮3超时及其他历史恢复/子进程失败未闭环。本批提高夹具可信度，不是完整稳定性或性能保证。保留策略/断电恢复、完整许可SDK版权NOTICE/MPL持久源码及20全文422审查历史缺口、最终来源签名公证更新信任release、真实配置加密历史迁移备份回滚生产单消费者、B1–B8唤醒听写默认Beam受限浏览器原Codex微信付款手机实收、参考视觉和完整桌面矩阵、macOS安装回滚/Windows构建封装真机全部保留。T1未整体验收，完整新版未交付、未安装，release关闭。

### 第80轮实际结果

北京时间2026-12-04 16:08:00 +08:00记录。文档142/142、526.414291ms、exit0；完整默认并发npm test 1391/1391、55891.005ms、exit0，无失败取消跳过。最大行setup17/populate47/authenticate2046/over-limit5372/corrupt-over-limit5522/complete5643ms，worker online59/receipt3269/exit3292ms，仅为本次结果；历史失败根因未闭环。未增加期限/降低并发/重跑刷PASS。原始日志/private/tmp/moss-r80-repro.log/exit、related.log/exit、related2.log/exit、docs.log/exit、full.log/exit。

此前84fcdea补推exit0后ls-remote超时已保留；后续固定GitHub API实际核对远端精确84fcdea334a92c71dc300870b7fec7d147915a53（moss-r80-remote-existing.json），旧提交同步已确认。新提交push与精确远端另报。仅test/helper/docs/计划日志变更，生产实现和真实数据不动，无新native/debug/WebView验收。完整新版未交付、未安装，release关闭。
