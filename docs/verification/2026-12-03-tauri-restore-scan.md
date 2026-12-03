# SC-20261203-026 恢复认证单次有界扫描

## 起点

第24轮读取规则、计划、日志；本地20a3f7593322a005e6553b7ac67d39f578c2760e，跟踪文件干净/原.local/。核对第23轮独立1142/1142和已有WebView两轮源不变PASS，未重跑旧构建。首次远端只读查询35秒外层超时，随后成功ps未见该Git通信残留；不能把查询超时说成远端不同或重推成功。只有根AGENTS.md。

## 实现

旧验证每行读取id/length/type，再单独按主键查询data，50000行产生50000次额外JS→SQLite查找。本批在相同只读连接和已核对的精确schema上使用一个有序SELECT：

`CASE WHEN typeof(data)='blob' AND length(data) BETWEEN ? AND ? THEN data ELSE NULL END AS data`

参数仍为32及RESTORE_LIMITS.rowBytes（256KiB），SQLite惰性CASE不把非法类型或过大密文带入JS；没有WHERE过滤，所有行仍返回id/size/kind，坏行不能被忽略。查询计划为一次SCAN sealed_messages，不再执行逐行主键查询。

- count(*)预检及逐行安全正整数ID、blob类型、行大小、50000行/64MiB累计密文、总时间、取消检查保持；逐条JRV1/AAD/GCM/JSON/role/content认证保持。
- 现在合规密文在iterator.next时即进入JS，先于budget.row；至多提前分配当前一条≤256KiB密文，随后校验实际Uint8Array长度与size相符。不是全表物化；生产用iterate，测试才用all。每条密文Buffer复制仍保留，不声称零拷贝。
- 超出单行范围的blob以及非blob返回NULL，不截断、不修复、不跳过；非法row.size仍由原budget拒绝。64行/8ms让出节奏、10秒worker预算、15秒测试期限、默认并发未改变。系统I/O阻塞和V8外内存仍不是硬进程上限。
- 不改正常写入、旧数据、迁移策略、权限、网络、UI、ACK、lease或退出语义。

## 测试与实际验证

- 新增真实SQLite投影测试：31/32/262144/262145/1048576字节blob、1MiB text及integer；每个ID都返回，仅32及262144字节blob返回data，其余NULL；EXPLAIN确认一个SCAN；源码守卫无旧getData/逐行主键SELECT。
- 新增130条已认证历史尾行拒绝：text/real/短blob/超长blob/错AAD/已认证但非法role，均拒绝且DB/key字节不变。原4096行让出取消、50000/50001实际worker、源不变、WAL及journal恢复测试仍保留。
- 编辑脚本写入测试后尝试给const p重新赋值，TypeError；检查部分副作用，测试已写入而仅排版未完成，之后只修正排版。首轮专项39/40，JS Number42被SQLite绑定为real而非预期integer；将投影夹具改为42n明确覆盖integer，尾行测试保留Number覆盖real。不是产品失败；原失败保留`/tmp/moss-r24-related.log`。
- `/tmp/moss-r24-related2.log`：40/40，5005.051375ms。
- `/tmp/moss-r24-rust.log`：58/58、5.12s，当前嵌入sidecar真实子进程IPC。
- `/tmp/moss-r24-build.log`：Tauri非安装49.70s。
- `/tmp/moss-r24-webview.log`：改动构建唯一一次两轮WAL+热journal实际程序驱动DOM恢复、历史/原事件ACK/排空停止及七源文件不变，T1_RECOVERY_SOURCE_UNCHANGED、PASS。非物理点击和任意数据库恢复。
- `/tmp/moss-r24-full.log`：完整1144/1144、65112.245666ms。最大行阶段累计0/55/3133/10022/10477/10762ms，准备约3133ms、认证段6889ms；通过原期限，但不同全回归的CPU/I/O负载不受控，不用单次时间声称加速比例或历史超时修复。已确定减少查询调用数量，不等于已证明端到端性能改善。
- `/tmp/moss-r24-mac.log`：非安装RUST_HOST_READY/APP_BUILT。最终文档/回归检查见操作日志。

## 仍未完成

本批推进有界恢复认证实现，不代表完整交付。第22轮15秒取消、authority deadline、历史返回1110无ACK、disable/实际恢复失败及13失败均未撤销；需要自然失败的细分阶段证据与长期负载验收。当前PASS不能证明间歇问题消失。

继续系统I/O退出延迟、崩溃残留保留清理、异常I/O取消全负载/后台功耗稳定、旧配置加密历史迁移回滚/生产单消费者；真实服务商聊天唤醒连续语音ASR播报退出恢复监听、右Ctrl录音插入复制Esc焦点权限互斥；项目Codex原聊天交接微信默认Beam完成弹框默认关闭HTTP/HTTPS浏览器语音、付款真实触发手机实收焦点保持；参考动效托盘穿透多屏DPI睡眠性能、可信运行时macOS正式分发授权安装回滚Windows构建打包真机。T1未整体验收、完整新版未交付、未安装，不恢复已移除面板，不改真实数据配置权限或.local/。

最终增加文档守卫后：/tmp/moss-r24-final-related.log 105/105、2964.746ms；/tmp/moss-r24-final-full.log 1145/1145、69592.68025ms，最大行累计0/33/3496/11495/11848/12324ms。不同负载下更接近原期限，进一步说明不能用查询数减少推断历史超时已修复。
