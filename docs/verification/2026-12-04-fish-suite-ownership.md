# Fish 测试构建与子进程归属（SC-20261204-074）

北京时间：2026-12-04 22:31:29 +08:00读取相关结果。第108轮第二独立批次。

## 直接证据与边界

前批SC073完整1564项/1563通过/1失败，136681.167542ms/exit1，test/rust-fish.test.mjs:154的cancel during synthesis drops the result silently and frees the assistant在23.202417ms内spawn共享rust-host/target/debug/moss-host ENOENT。保留/private/tmp/moss-r108-full.log/.exit。没有该时刻unlink/relink记录，因此不能归因某次Cargo，也不能闭环97/106/74/76历史原因。

检查现有Fish：默认使用共享target；ensureHostBinary存在检查到spawn之间没有文件生命周期所有权；spawn监听尚未装好便可能错误，旧after等待exit而非close且在spawn后才注册。复用SC063/064已有isolatedRustBuild与ownTestChild，不改变生产实现、不重复既有已成功构建/WebView。

## 修改

Fish默认一套件一唯一target，locked构建300000ms、无重试；套件结束清理自己目录，不碰共享target。MOSS_FISH_TEST_HOST仍支持外部二进制，生命周期由调用者负责。

在server.listen/spawn前注册资源清理；spawn后立即订阅ready/error/close/stdinerror，等待ready再写入，事件轮询/写入检查首个错误；清理先等真实close，再销毁held响应、关服务器、删HOME。error/exit不替代stdio close；kill失败/永不close仍不能保证释放，后代/总资源/输出边界未覆盖。启动前prepare等同步异常尚未完全覆盖；不声称通用fixture无泄漏。

## 验证

- 相关19/19、63937.47325ms/exit0（/private/tmp/moss-r108-fish-related.log/.exit），包含实际冷构建Fish全部9项、已有归属单测与新嵌套缺失host负例。
- 新负例在真正Node test进程中注入不存在的外部路径，删除NODE_TEST_CONTEXT，3000ms进程预算/5000ms外层/65536bytes输出上限：必须退出1、ENOENT、无hookFailed/timeout、真实runner退出后临时目录空。不把外部缺失路径演练写成原ENOENT因果证明。
- 原Fish 5000ms轮询/20ms间隔和45s请求配置不改，默认全回归并发不改。无放宽期限或成功重试。
- SC073已通过41/41、debug6.66s、两轮WebView及最终文档170/170、706.649041ms/0，未变不重复。SC073本地fcc76e0存在，push SSL connection timeout/128，独立query低速10s/128，本批开始时未确认线上更新。
- 本批完整回归与最终文档另记。

没有真实Fish付费API、有效模型、设备音频播放、真实微信/付款验收。测试合成音频与本地HTTP只能说明这些隔离逻辑。T1未整体验收；audio: false、codex: false、bundled runtime not available继续阻断完整新版，macOS生产安装不变、Windows未独立验收。完整T0–T4/B1–B8及许可/来源/签名/迁移/单消费者/回滚/权限/物理交互缺口保留；不读取.local/或真实数据，不安装，不登记goal_verdict。


### SC074 完整结果补记

北京时间：2026-12-04 22:35:45 +08:00读取结果。默认并发完整1566/1566、225693.259417ms/exit0，无失败/取消/跳过/todo（/private/tmp/moss-r108-fish-full.log/.exit）。保留SC073原完整1564项/1563通过/1失败，不以本次通过倒推历史原因。当前包含SC073实现的组合回归通过；不等于完整设置或T1验收。初始文档171/171、744.932584ms/0，最终文档更新后另执行；git diff --check通过。未改生产/原生/前端，复用SC073实际debug/WebView，不重跑未变成功项。对应提交仍以SC-20261204-074完整主题关联本条所在提交。远端发布在提交后执行，未预先记成功。
