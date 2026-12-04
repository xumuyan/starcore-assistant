# SC-20261205-010：Fish响应流限额与读取器清理

## 实现与兼容

新增readSpeechBody，真实AssistantService.speak不再调用response.arrayBuffer。仅接受body.getReader；每次read后检查signal及Uint8Array长度，超过20MiB立即拒绝，不继续下一次read。首个非空块惰性分配固定20MiB缓冲，按offset复制，仅返回已写入区域；不保留任意数量chunk对象，不依赖Content-Length。空/非法/缺stream拒绝，无arrayBuffer回退。HTTP非成功也取得reader并取消未读body。

未到EOF的失败await一次reader.cancel，finally一次releaseLock；保留第一个失败（包括undefined），cleanup失败不覆盖主因；正常EOF无需cancel。释放失败不返回可播放结果。成功/错误均在清理后返回，由原服务决定一次fallback且不重试。取消仍通过generation/signal抑制过期播放。45秒超时、20MiB产品限制不放宽，提醒与系统语音兼容。旧注入测试transport升级为stream contract，不保留无界测试专用fallback。

## 已执行

- 起点e921c03310fa03e9c4430e93d99986b3986f7731，跟踪干净/原.local/未读；121完整1707/1707、debug8.69s/两轮WebView、docs183原始成功记录复用，未重复；push128/低速15秒与最终query ETIMEDOUT已核实，无成功发布证据。
- 本轮live remote-before status0/exact7b102b1cc9382f8dcf7df0546edbd11644cf2976，确认121尚未上线，不重复成功推送。普通push留待本批提交后，禁止强推。
- 真正red3/3失败、109.701959ms/1（r122-red）：有序字节流没有play，超限未调用cancel，HTTP错误未清理body。
- 修复后相关61/61、435.836125ms/0（r122-related）；扩展96/96、1235.889875ms/0（r122-related-final）；最终99/99、1340.515791ms/0（r122-related-complete）。新增19项，原generation及HTTP取消测试升级stream后仍通过。
- 新覆盖：字节视图offset/顺序、精确20MiB、单块/累计超限停止、空块及空流/非法块、重复使用源buffer复制、缺流拒绝、正常EOF/读失败/HTTP错误/释放失败、undefined主因与cleanup异常优先级、预取消以及read/cancel分别延迟结算、三项真实loopback HTTP成功/超限/HTTP429未结束body。HTTP各5000ms，其余3000ms，不延长预算。
- HTTP只向loopback发送合成凭据与字节，等待实际response close，服务工作结算并关DB/server后清理各自临时目录。不调用供应商，不读取真实聊天/音频。原始/private/tmp/moss-r122-{red,related,related-final,related-complete}.log/.exit。
- 构建、完整、WebView、文档结果另记实际输出，未执行不预填。

## 限制与完整目标

固定20MiB累积缓冲不是总RSS上限：当前fetch chunk/底层队列、base64/event序列化与原生播放另占内存；单个源chunk在校验前已由transport分配。小响应也会分配20MiB累积缓冲，不声称最小内存。无限零长度chunk或不结算read/cancel仍可能等待；没有timeout后假报清理完成。释放一次不证明物理资源回收；主因优先会保留cleanup不确定性，未建立全服务资源故障账本。cancel仍同步；不等于回滚、全部资源drain或物理停止。未完成answer回调后历史/唤醒重入、永久阻塞及总资源策略。

T0–T4/B1–B8完整范围不变：真实唤醒连续对话声音字幕右Ctrl跨应用听写，完整历史设置、生产配置加密历史迁移备份回滚单消费者，供应商/Codex原聊天交接/默认Beam/受限浏览器/微信付款手机实收，参考视觉焦点穿透多屏DPI/Spaces睡眠/键盘VoiceOver，长稳断电恢复，许可持久源码分发来源签名公证更新信任，macOS安装回滚及Windows独立真机仍未验收。本机HTTP不是供应商TLS/TCP-RST、有效模型麦克风或扬声器验收；新壳audio: false、codex: false、bundled runtime not available仍在；T1未整体验收，完整新版未交付/未安装。未读.local/与生产数据，未替换生产应用，未登记成功goal_verdict。

## 最终执行结果

- debug7.79s/0；两轮实际合成WebView start/service/ping/stop、T1_RECOVERY_SOURCE_UNCHANGED、T1_WEBVIEW_CHECK PASS/0（r122-build、webview），未安装，不等于真实播放验收。
- 默认并发npm test1727/1727、182918.866959ms/0，0失败/取消/跳过/todo（r122-full），本轮一次全量，未调整并发/预算。全量后仅文档及当前计划结果文字更新。
- 无Swift/Rust源码修改，复用115原生成功证据；嵌入JS本轮重建/实际WebView。未读真实生产数据。
- 本轮提交后普通push需同时补齐121的e921c03；线上结果以实际输出与独立精确哈希查询为准，不预填成功。
