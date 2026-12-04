# 关闭等待异步取消（SC-20261205-001）

北京时间：2026-12-05 00:06:18 +08:00读取结果。

## 起点

113轮起点61a751e8852bcfc28ed5f5ab13d58357e81fc8ae，跟踪干净，原.local/未读。原112相关49/49、1034.166959ms/0；完整1585/1585、184611.063084ms/0；最终docs174/174、674.35275ms/0；debug6.83s及两轮WebView通过，直接读取复用未重复。原push和独立remote完整61a751e/0已确认发布，本轮实时查询尚待结果，不把未返回说成通过或失败。

## 实现和复现

旧close只捕获service.cancel同步异常、忽略返回值。当前AssistantService.cancel仍为同步函数；通过mock其返回受控Promise验证未来/替代异步实现边界，不宣称真实供应商或音频取消故障。6个临时加密SQLite测试覆盖resolve/undefined/Error、工作先结束/取消先结束：旧实现6项/1通过/5失败、174.976958ms/1（r113-red），工作先结束时提前清DB，取消拒绝未传播；取消成功且先结束的一项原本已通过，不写成全部失败。

close先预约稳定completion后，用Promise.resolve(service?.cancel()).catch(recordFailure)立即观察拒绝，再等待starting、pending及cancellation，最后单次releaseService。同步cancel throw仍捕获；then getter throw经Promise assimilation处理，拒绝不会等到drain末尾才挂监听。首个观察到的失败值包括undefined保留，后续DB错误不覆盖；abort早先同步失败优先级不变。

## 验证

- 相关57/57、752.514542ms/0（r113-related）：原关闭/配置聊天drain/request-session，加6种异步顺序与thenable重入、then getter异常。保留3000ms，不放宽断言。两个操作任一未settle时关闭不得完成、DB不得关闭；均结束后检查一次DBclose、keys清空、稳定Promise；拒绝保留同一失败值。红测试给原Promise额外挂catch避免旧忽略行为造成未处理拒绝，修复实际监听由then getter用例及生产实现共同核对。
- 新debug5.96s/exit0（r113-build），两轮实际WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r113-webview）。无Swift/Rust源改动，不重跑未变mac构建。
- 完整默认并发npm test和最终docs后记，git diff --check提交前检查。

## 遗留边界

仅close发起的service.cancel返回值被等待；配置/文本/显式cancel等其他调用点不由本批变为异步协议。服务未将全部真实资源返回到取消Promise，就不能由适配层证明资源释放。永久不settle取消会继续占有关闭状态，没有凭超时丢掉资源；强制停止策略/真实设备/供应商/全部业务未验收。初次实现遗漏startup自行失败清理与取消重叠，续检与修正如下。EventTarget监听器异步异常、构造失败资源、实际物理清零仍未解决。phase closed不是失败资源释放成功。

完整T0–T4/B1–B8范围不变：视觉焦点穿透、多屏/DPI、Spaces睡眠、生产单消费者、真实加密配置历史迁移备份回滚、真实唤醒连续对话声音字幕右Ctrl听写跨应用写入、完整历史设置、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源断电恢复、许可持久源码分发来源签名公证更新信任、macOS安装与Windows独立验收仍未完成。audio: false、codex: false、bundled runtime not available仍存在；T1未整体验收，完整新版未交付/未安装。

原始证据/private/tmp/moss-r113-*.log/.exit，不读真实数据、不安装、不提交载荷。无goal_verdict调用或登记，不编造ID。


### 同批重叠路径修正

完整回归启动后续检发现startup catch会自主releaseService，与异步cancel重叠时提前关闭DB；新增测试1失败（单项132.172125ms，1 !== 0，r113-overlap-red），不是可留待以后而宣称本批完整通过。修复startup catch在closing已存在时把清理交给close owner，避免循环等待starting/closing；无close时仍立即清理。最终相关58/58、1684.283375ms/0（r113-related-final）、debug15.88s/0、两轮实际WebView PASS/源未变/0（r113-build-final/webview-final）。第一次完整回归运行期间发生源码变化，只作中间观察，不可证明最终输入；等其自然结束后再执行最终完整回归。原57项/第一次build成功不代表重叠修正后的证据。


首次完整已自然结束1595项/1594通过/1失败、157607.713917ms/exit1，无取消/跳过（r113-full）。唯一失败为重叠用例1 !== 0；运行期间文件变化，不能作固定输入验收。修正后最终完整另起r113-full-final，保留该失败不覆盖。本轮live远端最终SSL connection timeout/128（r113-remote-initial），不是对既有112成功发布的否定，也不能证明113最新远端状态。


### 最终组合结果

北京时间：2026-12-05 00:13:27 +08:00读取修正后默认并发完整npm test：1595/1595、176711.578458ms/exit0，无失败/取消/跳过/todo（r113-full-final）。保留中间1594/1595失败及红测试。最终相关58/58、1684.283375ms/0，新debug15.88s/0及两轮实际WebView PASS/源未变/0；初始docs175/175、566.348042ms/0；文档最终更新后检查，提交前git diff --check。未安装、未读取真实数据，完整T0–T4/B1–B8未整体验收，完整新版未交付。提交为本条所在提交fix: [SC-20261205-001] await cancellation settlement before close，随后普通push和独立remote查询，不预先写成功。
