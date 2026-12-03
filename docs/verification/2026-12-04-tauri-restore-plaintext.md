# SC-20261204-021 恢复校验明文复制优化

北京时间2026-12-04 06:39:40 +08:00，起点5e59dc80406e93d6b81ac2b5c4dff148a6ba51f3。已读根AGENTS/PLAN/operatelog，无嵌套规则，跟踪干净仅原.local/。任务源码镜像未挂载，无观察到的遗留cargo/rustc/hdiutil/git-remote/探针进程。远端只读查询20秒ETIMEDOUT，未盲目重推；归档442份已有成功核验证据，本轮没有重复下载/还原/安装。

## 失败证据及修改依据

上轮独立审计/tmp/moss-r52-audit-summary.json和full.log确认1271通过/1失败/0取消/0跳过、98930.764625ms、exit1；失败是50000条恢复deadline。authenticate开始4073ms（含fixture前置耗时），worker online98ms，8秒时sqlite=38038/1188 crypto=190140/1548 yield=759/3045，exit10050ms。ELU active7913ms不是CPU；CPU样本680+36ms，阶段时间含调度延迟/未覆盖其它操作，不足以认定根因。历史实现1272/1272与审计1271/1分别保留，绝不以一次后续通过抹去失败。

代码中每行cipher.update后无条件Buffer.concat与cipher.final输出，GCM通常final返回空Buffer，仍复制全部明文。这是可确定减少的一次整段复制；不是已证明的超时原因。

retained-session.mjs改为先保存update返回的临时明文，再调用final完成认证，之后仅在tail非空时按字节concat，空tail直接把原Buffer交JSON.parse。保留非空尾部路径，避免分段转字符串破坏跨边界UTF8。final抛错时从不JSON.parse。JRV1/id/AAD/tag/role/content/schema校验及逐行预算、64行/8ms让出、10秒worker/15秒最大行用例、默认并发、实际exit拥有drain、所有源文件不变及key处理边界均保持。未移除诊断或把最大行用例改为无仪表版本。明文Buffer仍由GC管理，不声称安全内存擦除、全局零复制或吞吐/功耗改善。

## 验证

新增test/desktop-restore-plaintext.test.mjs三项真实SQLite/加密用例：正常GCM空尾部确实把原update Buffer送入解析；受控把真实解密字节拆在界字符UTF8内部，非空tail按完整字节拼接并正确解析；损坏真实tag时update产生临时明文但final拒绝，JSON.parse调用数必须为零。每项都检查数据库字节保持，成功用例也检查key文件不变。现有key复用、偏移视图、最后行AAD/tag错误、边界/取消/最大行/实际退出用例共同验证，不用纯实现快照替代行为测试。

/tmp/moss-r53-related.log：26/26通过，2704.141584ms；最大行worker receipt1210ms、exit1213ms、全部最大/超限/损坏超限阶段完成2296ms。此专项负载不同于完整回归，不能与上轮full或audit作可靠性能比率/根因比较。后续完整回归和嵌入运行验证另记。

## 未完成范围

恢复deadline历史故障尚未证明根治；需要默认并发/实际生命周期长期证据及必要进一步诊断。源码442归档仍待受限流式还原、完整目录源解析、执行权限策略、干净构建与最终产物对应。原244许可盘点11项全文缺失、新198包独立审查、Apple SDK/npm/Node/Rust/系统组件/Unicode/MPL通知修改源码分发仍待完成。正式发布者信任更新、签名公证release、旧配置加密历史迁移回滚/生产单消费者、后台稳定功耗/异常退出恢复WAL播放ENOENT等历史缺口、真实聊天唤醒连续ASR播报监听、右Ctrl安全插入/复制/Esc焦点权限剪贴板互斥、B1–B8历史设置项目Codex原交接微信默认Beam受限浏览器语音、视觉/托盘穿透多DPI/Spaces睡眠、付款页面和手机实收、macOS授权正式安装回滚及Windows构建打包真机仍未整体通过。release关闭；T1未整体验收、完整新版未交付、未安装。

- 最终验证：/tmp/moss-r53-full.log完整1276/1276通过、0失败/取消/跳过、90966.165542ms，exit0；最大行用例9637.800875ms、worker receipt6664ms/exit6732ms。/tmp/moss-r53-rust.log真实Rust68/68、5.12s；build.log Tauri debug构建49.21s通过；webview.log两轮start/service/ping/stop及T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS。/tmp/moss-r53-docs.log文档117/117、852.755916ms。构建使用现有共享依赖缓存，不是442包隔离目录源构建证明；无原生源码修改，未重复Swift/Mac生产构建或安装。修改后一次完整通过不足以证明历史deadline根因已解决。
