# SC-20261204-007 运行时清单读取边界

## 起点和问题

本轮起点32e8b1f0e3d1016c6499218fac6c50509e9fe096，跟踪干净仅原.local/；读过AGENTS/PLAN/operatelog，无适用嵌套规则。本次只读远端查询20秒ETIMEDOUT，不将上轮推送失败当作成功；上轮独立查询远端仍f84777c，本地006尚未确认上线。核实/tmp/moss-r38-audit-full.log1208/1208、61322.162208ms及audit-artifact记录：固定Node/LICENSE哈希成立，但manifest符号链接和超过2MiB空白均被接受。此缺口不表示二进制哈希被绕过；006“拒绝符号链接/有界读取”只能用于当时的Node/LICENSE/归档，不能概括所有制品文件。

## 修复

保留原读取行为先提取readRuntimeManifest并接入verifyRuntime，再新增链接与超限测试，/tmp/moss-r39-before.log实际6通过/2失败（Missing expected exception）。然后将原打开描述符读取提取为内部readRuntimeFile：O_RDONLY|O_NOFOLLOW|O_NONBLOCK、fstat普通文件/正尺寸/上限、按stat大小分配与循环读取、截短和多余字节拒绝、finally关闭。readPinnedFile在此基础上保持原固定hash校验。

manifest必须使用相同reader、4096字节上限，读取前限制分配；fatal UTF-8解码、不忽略BOM（保留给JSON拒绝），然后JSON.parse及既有固定字段/顺序/无额外字段比较。合法清单和4096字节含JSON空白可通过；4097字节、2MiB、链接、目录、FIFO、空文件、坏UTF-8/BOM/JSON/身份拒绝。FIFO子进程2秒守卫，确认无writer时不会阻塞等待；没有改变产品IPC/恢复预算/默认并发。

O_NOFOLLOW只限制末级文件路径，不宣称拒绝所有祖先目录链接，也未增加恶意同账户竞态防护/签名或release启动接线。4096是本批清单新输入边界，非放宽既有业务期限。现有固定Node/LICENSE hash、离线默认、无安装和release gate保持。

## 验证

- /tmp/moss-r39-related.log18/18通过、296.658167ms，覆盖上述变化和原packaging回归；包含验证函数接线路径检查。
- /tmp/moss-r39-artifact.log复用/private/tmp/moss-node-runtime-xETdGY，不重新提取或改候选。真实临时副本经verifyRuntime拒绝链接、4097和2097652字节清单，接受4096字节；恢复原清单后副本通过。原node/LICENSE/manifest三个hash前后一致；测试拥有的副本删除。
- 本批仅离线制品读取变化，无原生/运行时执行路径变化，不重复已成功的候选Node58项、WebView、构建或安装。完整回归另记。

## 完整目标

T1未整体验收、完整新版未交付、未安装。此修复不是release可信内置路径接线、产品签名公证或完整依赖许可验收；后续仍需Node封装/签名更新策略、旧配置加密历史迁移回滚/生产单消费者、后台稳定功耗与异常I/O取消退出残留、历史ENOENT及恢复/WAL/播放间歇问题、真实聊天唤醒连续ASR播报恢复监听/右Ctrl听写写入复制Esc焦点权限互斥、统一历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页面手机实收焦点及macOS正式分发授权安装回滚Windows构建打包真机。不恢复取消的工作台/项目面板，不触碰真实数据、配置、权限或.local/。

## 最终结果

完整/tmp/moss-r39-full.log1214/1214通过、0失败/取消/跳过，66849.083167ms；相关含文档121/121、588.061084ms。最大行累计authenticate4095/complete12512ms、worker online77/receipt7717/exit7759ms，最终sqlite50012/1177ms、crypto250000/1635ms、yield911/2854ms；不是历史间歇问题根因修复证据。

成功进程快照/tmp/moss-r39-final-processes.txt未见本任务probe/编译器/Git远程残留，既有服务未动；仅对变化批次执行一次完整回归，不重复不变代码求PASS。
