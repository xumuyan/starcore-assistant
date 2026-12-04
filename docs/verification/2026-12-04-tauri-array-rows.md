# SC-20261204-026 恢复扫描固定列序

北京时间2026-12-04 08:44:48 +08:00（第59轮接续检查时刻，非第58轮开始时间）。起点0b61d1a278017ef275060901e16fba83cbd618b2；已读根规则/PLAN/operatelog，无嵌套AGENTS。第58轮中断时仅生产retained-session及两个测试文件修改，专项34/34已完成；接续核对diff、日志和进程后复用结果，未重复该专项。仅原.local/未跟踪，无相关native/git/cargo/rustc/hdiutil残留。未动真实数据/已安装应用/源码镜像。

## 历史失败与发布状态

/tmp/moss-r57-audit-summary.json与audit-full.log：独立完整1291项，1290通过/1取消，exit1，128923.199167ms。最大行用例15109.318625ms、test timed out after 15000ms；worker receipt9680ms/exit9762ms，此次是整个用例15秒超时，并非10秒supervisor期限超时。populate97/authenticate4342/over-limit14140/corrupt-over-limit14610ms；未记录complete。历史第56轮supervisor10018ms失败另存，不混同、不用本批PASS覆盖。

第58轮GitHub API查远端仍d5249a63fbc676415cf2232e2a3954836dbd4732（/tmp/moss-r58-remote-initial.json），SC025尚未上线；原两次push低速失败。SC025本地提交保留，无历史重写。本批之后普通push将包含SC025和SC026，结果需精确核对，发布不是部署。

## 改动与合成观察

恢复的固定SQL仍为id,length(data),typeof(data),惰性CASE guarded data，ORDER BY id；没有WHERE/LIMIT、截断或跳过行。仅该statement启用Node 24 SQLite setReturnArrays(true)，逐行解构[rowId,size,kind,bytes]，避免每行构造带命名列属性的对象。schema/metadata/count查询继续默认对象返回，未改变存储schema或文件内容。

逐行ID safe integer/正数、blob类型、size/总量/行数/时间检查与Uint8Array精确长度保持；非零byteOffset的共享密文视图仍精确限定。每行独立GCM、同一验证内唯一KeyObject、AAD绑定rowId、final成功后JSON.parse、role/content检查、原yield/abort与actual-exit ownership保持。没有改10秒supervisor、15秒用例、默认并发、资源限制和50,000/50,001边界；无重试/减少验证/放宽断言。

第58轮/tmp/moss-r58-scan.mjs及scan.json：同一内存SQLite 50,000行、每行80字节合成blob，以object/array/array/object顺序各完整扫描一次；均count50000/sum4000000，对象129.444125/163.706667ms，数组69.480959/70.010833ms。只测SQLite取行，不含GCM、文件I/O、完整恢复和并发负载；不是历史超时根因证明，未承诺全路径速度/功耗/内存改善。没有永久增加性能阈值测试。

## 测试与构建

第58轮专项初次33/33、3808.343583ms；增加错位拒绝用例后34/34、3836.922708ms（/tmp/moss-r58-related2.log）。覆盖真实SQLite object/array结果逐值一致、最小/最大合法尺寸、超限和非blob为NULL、ID全保留、独立statement默认shape不受影响；129行完整GCM/尾行坏AAD/tag拒绝/密钥原字节不变；非零offset前后垃圾边界的原密文视图检查；错位列、非法ID、错误size/kind/null在加密前拒绝；原最大行完整认证、50,001拒绝、父线程响应、实际退出与原scope清理保持。原source-shape断言按固定数组取值更新，其功能断言和真实加密检查未删。

第59轮构建与完整回归结果待实际执行后填入。未执行内容不计通过。

## 未解决范围

固定数组是取行实现优化，不能单独代表恢复稳定性验收；长时后台、异常I/O、WAL/播放configured/ENOENT/IPC ACK历史故障继续保留。许可763引用既有核验复用，21全文缺项/complete:false，仍需版权/NOTICE/Apple SDK/MPL与源代码持久分发、完整npm/系统SDK/build-script到最终产物来源对应；release/发布者签名公证更新信任、旧配置加密历史迁移回滚/生产单消费者、真实唤醒连续ASR播报监听恢复/右Ctrl安全写入复制Esc权限焦点/B1–B8及原Codex/微信/默认Beam/受限浏览器语音、视觉桌面矩阵与付款手机实收、macOS正式安装回滚/Windows构建打包双平台真机交付均未完成。release关闭，T1未整体验收，完整新版未交付、未安装。

## 第59轮实际执行

原生真实child/桥接测试68/68、6.73秒、exit0（/tmp/moss-r59-native.log/exit）；Tauri dev构建1m24s、exit0（build.log/exit）；实际WebView两轮start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS、exit0（webview.log/exit）。npm run build:mac:check得到APP_BUILT、exit0（mac.log/exit），仅dist构建未安装；其后ps查询已退出PID返回1仅表示无该进程，不是构建失败。文档122/122、2878.158209ms（docs.log）。完整回归另记。

完整npm test默认并发1293/1293、119932.959959ms、exit0，无失败/取消/跳过（/tmp/moss-r59-full.log/exit）。最大行13342.033ms、worker receipt7847/exit7890ms，sqlite50012/981、crypto250000/1673、yield895/3477；50,001及损坏超量拒绝和源字节保持通过。单次耗时较历史改善不证明因果或长期稳定，历史第56轮supervisor与第57轮15秒用例失败仍保留。git diff --check通过；没有降低并发、扩大预算、重跑未改变完整套件获取PASS。
