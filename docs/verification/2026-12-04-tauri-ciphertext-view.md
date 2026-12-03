# SC-20261204-003 恢复认证有界密文视图

## 起点与独立失败

第36轮起点d9933e69de1ffde384bd4578f67416414b7d2fac，跟踪干净仅原.local/。读取AGENTS/PLAN/operatelog，无适用嵌套规则。上轮普通推送并精确核对已成功；本轮只读远端20秒ETIMEDOUT，未盲目重推旧提交，不撤销此前已知上线事实。

核实/tmp/moss-r35-audit-full.log1186通过/1失败/2取消、158223.847792ms：最大行15170.501792ms触发15秒外层，累计authenticate8421ms/worker exit6471ms无receipt；损坏WAL5117.72125ms触发5秒外层；rust-chat-lifecycle.test.mjs:231播放归属测试43817.14925ms在harness等待configured时失败，尚未到播放ID断言，不能归为工具链缺manifest或认定播放逻辑根因。原执行1188通过/1监督失败也保留，不以新通过覆盖旧失败。

## 产品改动

仅desktop/sidecar/retained-session.mjs：在原instanceof Uint8Array/精确byteLength及budget.row检查后，Buffer.from(row.data)改为Buffer.from(row.data.buffer,row.data.byteOffset,row.data.byteLength)。Node的前者复制TypedArray有效字节，后者构造同一backing ArrayBuffer的有界视图；避免每条密文在JS层再次整块复制。不是SQLite原生读盘零复制，也不是全链路零复制。

原32字节下限/256KiB行/64MiB总量/50000行/10秒/64行或8ms让出保持，guarded CASE scan、每行独立GCM/IV/AAD/tag/final/JSON/role/content与单次KeyObject不变。认证过程不改源字节，当前行所有GCM调用在下一次迭代之前完成，异步让出只在该行认证完成之后。没有扩展视图到整个底层buffer，没有修改LocalVault写入/历史存储/配置协议、添加缓存重试或减少认证。减少一次复制不证明RSS/端到端延迟/功耗改善或历史超时修复。

## 新测试与实际检查

test/desktop-restore-key.test.mjs新增2项真实129条SQLite密文测试（交替角色、合成Unicode）：包装原Statement迭代及crypto，只观测不替代密码实现。真实Uint8Array与故意放在非零偏移/无效前后填充中的subview分别验证IV/tag/update共享当前行backing buffer、偏移长度精确、129次final成功、所有输入backing字节及数据库/master.key不变。全部包装finally恢复并syncBuiltinESMExports。源码守卫保留NULL投影/完整无WHERE或LIMIT扫描及行预算。原末行错误AAD/tag/密钥导入失败清零/预取消和行大小边界测试继续保留。

相关/tmp/moss-r36-related.log35/35、3589.212583ms；低负载最大行累计authenticate1297/complete3062ms，worker online54/receipt1599/exit1605ms，sqlite50012次/249ms、crypto250000次/368ms、yield783次/500ms。不是与旧版本同环境对照，不声称提速。

变化产品路径实际验证：/tmp/moss-r36-rust.log58/58、5.05s；/tmp/moss-r36-build.log Tauri调试构建53.77s；唯一该构建WebView /tmp/moss-r36-webview.log两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS。内部恢复历史/Unicode DOM/ACK/drain检查通过，不是物理输入或视觉/音频验收。没有Swift/Rust原生源码改动，不重复旧Mac/T0/exit构建或安装。成功进程快照/tmp/moss-r36-after-webview.txt保留；未结束既有服务。完整回归另记。

## 完整目标仍未交付

T1未整体验收、完整新版未交付、未安装。继续恢复全负载最大行/WAL/播放初始化超时诊断、后台稳定功耗异常I/O取消退出残留；旧配置加密历史迁移回滚生产单消费者可信运行时完整许可；真实聊天提供商、唤醒连续ASR播报恢复监听；右Ctrl听写安全写入复制回退Esc跨应用焦点权限互斥；统一历史设置项目Codex原聊天交接微信默认Beam完成弹框与默认关闭受限浏览器语音；参考动效托盘穿透多DPI/Spaces睡眠性能；付款真实页面手机实收焦点；macOS正式签名公证授权安装回滚及Windows构建打包真机。不修改真实数据配置权限/.local/，不调用外部付费服务，不恢复已移除工作台导航。

## 最终回归

相关含文档/tmp/moss-r36-docs.log104/104、466.663917ms。完整回归/tmp/moss-r36-full.log1192/1192通过、0失败/取消/跳过，68466.347667ms。最大行累计authenticate3696/over-limit11856/corrupt-over-limit12158/complete12405ms；worker online83/receipt7927/exit7955ms，最终sqlite50012次/1118ms、crypto250000次/1605ms、yield925次/2921ms。损坏WAL2467.792333ms、播放归属170.243542ms通过。不是同环境旧新对照、不证明历史间歇失败已修复；尤其播放路径未改，不能用此次通过归因本批复制优化。

成功最终进程快照/tmp/moss-r36-final-processes.txt未见本任务probe/编译器/Git远程进程，既有服务不动。没有重跑同代码求PASS；T1整体/真实产品/完整交付仍未验收。
