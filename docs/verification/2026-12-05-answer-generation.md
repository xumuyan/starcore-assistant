# SC-20261205-012：回复回调后的历史与唤醒归属

起点be0c95b2772f89266e5487cb36d6ffb4a04ffe04，跟踪工作区干净、原.local/未读。已读取123原105/1734/185、debug7.48s/两轮WebView成功记录并复用；push128/最终query128仍失败，不重复成功操作。本轮remote-before独立查询45秒ETIMEDOUT/statusnull/SIGTERM，无实时远端哈希；用户所附独立审核是历史证据，不是当前工具执行或成功验收登记。

## 实现

answer入口捕获generation与controller，已取消入口不发消息；message回调后重新校验再record，record后校验再激活45秒连续对话。project本地问答在answer之前预约generation/busy/controller，并把answer纳入原try/finally归属保护；回调取消后旧speak会被既有检查抑制，旧finally不能清掉新请求。

正常chat/project以及save=false提示兼容。消息事件已发出不撤回；取消前已写入的历史不回滚；清空回调完成后旧答复不再写回。没有修改Codex提交语义、供应商重试、超时、声音开关或配置迁移。

## 实际测试

新测试采用临时真实加密SQLite与受控合成聊天，不读取真实配置/聊天，不向供应商请求。首批10项旧实现8失败/2通过、205.492791ms/1；正常项目/save=false原本通过，不冒充红测试。修复后相关113/113、1170.788791ms/0；最终118/118、1579.9405ms/0。新增13项每项3000ms，不延长预算。

覆盖chat/project/missing-key消息回调sleep或clear后无迟到状态/历史/唤醒/朗读，project回调启动新请求不覆盖controller/busy与历史，正常项目一次朗读，save=false不持久化，直接answer重入只保存新答复，预先abort无事件，record后取消不重启唤醒，项目ready状态回调取消不朗读但保留已经完成的历史。原始/private/tmp/moss-r124-{red,related,related-final}.log/.exit。

## 完整范围与限制

cancel仍同步；此批不是全服务async drain、清理确认或全回调重入证明。未解决text前段user/stopAudio回调、configure、Codex外部投递和所有异常路径。record边界测试为注入，未证明原生SQLite执行中可中断；已发生写入/事件不回滚。永久未结算read/cancel、总体资源、同用户竞态仍待处理。

T0–T4/B1–B8范围完整保留：真实参考视觉焦点穿透、多屏DPI/Spaces睡眠/键盘VoiceOver、生产运行时/单消费者、真实唤醒连续对话声音字幕右Ctrl跨应用安全写入、完整历史设置与生产配置加密历史迁移备份回滚、供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收、永久阻塞总资源长稳断电恢复、许可持久源码分发签名公证更新信任、macOS安装回滚与Windows独立构建真机仍未验收。audio: false、codex: false、bundled runtime not available、platform isolation not implemented仍在；T1未整体验收，完整新版未交付/未安装。未安装生产应用、未读.local/、未声称成功登记goal_verdict。

无Swift/Rust源码改动，复用115原生成功记录；受影响嵌入JS本轮构建/WebView及完整回归结果另记实际输出。

## 最终实际结果

- debug6.73s/0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r124-build/webview），未安装，不等于真实声音设备验收。
- 默认并发npm test1748/1748、192355.553041ms/0，0失败/取消/跳过/todo，本轮一次全量，预算未放宽（r124-full）。全量后仅文档/当前计划结果文字更新。
- 提交后普通push与独立远端精确查询另按实际结果，不预填成功；123本地提交仍保留。
