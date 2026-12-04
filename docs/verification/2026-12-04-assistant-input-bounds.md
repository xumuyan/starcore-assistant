# SC-20261204-062 host输入分帧保留上限

北京时间2026-12-04 19:37:16 +08:00读取专项结果。起点d57234a6da062def9405386b7dc7f58c7f3d6a46跟踪干净/仅原.local/；根规则PLAN/log与src/test/test-helpers/docs嵌套规则检查完成。选定git-remote/cargo/rustc/probe进程未发现，不泛化为全系统无孤儿。96轮25/1491/158原始log/exit0及push0复用，实时远端精确d57234a6da062def9405386b7dc7f58c7f3d6a46，不重复成功测试/构建/push。最终文档413.138084ms与较早427.192292ms区分，两者均0。未读.local/或私有运行数据。用户审计/goal_verdict属历史，本轮无该工具调用。

## 问题与改动

host原readline只在完整line后判断length>3*1024*1024；无换行输入可在内部_line_buffer累积。独立原机制探针用实际Node24 readline/PassThrough、原crlfDelay Infinity写49个65536字节ASCII块，完整行0但内部保留3211264 UTF16单元，大于3145728；通过符号描述_line_buffer观察，为该Node版本私有实现证据，不是正式接口/host堆测量。/private/tmp/moss-r97-readline-probe.log/.exit退出0，验证缺口存在，并非负向失败测试。

新增src/assistant-input.mjs，host用createAssistantInput(process.stdin)替换readline；默认保持原3 Mi UTF16单元上限（不是UTF8字节上限）。StringDecoder按最多4096字节切片解码，CR/LF/CRLF兼容；超过上限立即清空片段并丢弃到分隔符，随后恢复。不在分隔符前解析JSON，不发新增错误事件，保留原超长行静默丢弃与最终无换行合法片段行为。小片段合并后存储，避免每字节一个数组元素；bufferedLength/Segments只读指标用于测试，不泄露内容。输入stop清空保留文本/decoder余字节，并拒绝当前chunk剩余与后续输入；host shutdown设置closing后调用stop。监听end仍完成既有幂等shutdown，既有line长度防御检查保留。

保留字符串长度不超过limit，数组片段数为O(limit/4096)，解码切片有界；拼接/JS引擎字符串底层/源chunk/Node管道buffer仍可能占用额外内存。本批不是总堆/RSS/所有pending请求的字节或计数上限，不声称安全擦除。仍会消费丢弃后续输入，未停OS读取；超长无换行输入虽不保留正文仍耗CPU/IO。接口面向未设置encoding的Buffer readable，与host stdin一致，不是任意string stream替代。输入流error/premature close与外部截止仍未新增策略。

## 验证与保留失败

新增test/assistant-input.test.mjs六项：所有分割点/逐字节UTF8与实际readline结果对照，CR/LF/跨块CRLF和EOF片段；四UTF16单元精确emoji边界；8192次单字节累积后仅≤3segments，超限立即长度/片段0，继续100块4096仍0，换行后恢复；超长EOF丢弃；stop在当前chunk回调中立即丢弃其余/后续数据并end清监听；非法/EOF不完整UTF8兼容。

首轮相关26项25通过1失败，1489.566792ms/exit1：decoder.end返回的替换字符被当成最后一行，实际readline丢弃该不完整后缀。没有弱化对照断言；实现改为忽略decoder.end返回值，已解码非法字节的替换行为保持。原始/private/tmp/moss-r97-related.log/.exit保留。不是历史超时根因，也不是旧host负向失败。

新增test/assistant-host-input.test.mjs：实际host，无hook、无IPC、无模型/网络，用独立临时HOME/state，逐块等待stdin.write callback发送49×65536超长ASCII，CR与LF分开发送，再把含合成emoji的configure JSON在UTF8中间拆开，最终无换行EOF。实际child0/signalnull、configured恰好1、无error事件。此用例证明协议恢复/EOF兼容，不单独证明内部内存界限，也不声称有效模型或业务整壳验收。child4s watchdog/test5s/65536byte输出上限，失败只kill owned child，await close再删fixture；没有OS沙箱声明。

修正后的输入专项7/7、174.782708ms/exit0；最终相关27/27、1570.624208ms/exit0（新增输入及既有取消异常、真实EPIPE、延迟输出、host drain/HTTP/听写容量/监听），无失败取消跳过。最终相关是在实现兼容修正后的回归，不是为覆盖失败而重复不变成功测试。原始r97-input/related-final.log/.exit保留。

## 构建与完整目标

无Rust/Swift源或当前T1嵌入service-bootstrap依赖变化，复用89轮debug/WebView及既有native构建检查，不重复构建/安装。完整默认并发和文档结果后记，不以构建复用代替本批回归。外部强杀/stuck、取消失败后的工作、总资源/输出背压、历史74/76根因仍未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第97轮完整回归未通过

北京时间2026-12-04 19:40:30 +08:00核对实际结果。输入专项7/7（174.782708ms/0）、修正后相关27/27（1570.624208ms/0）、文档159/159（569.269375ms/0）。完整默认并发npm test 1499项/1498通过/1失败/0取消/0跳过，78006.167167ms/exit1，不能交付通过。失败为test/rust-chat-lifecycle.test.mjs的cancel then immediate text: stale success cannot release the new busy owner（31.485583ms），spawn rust-host/target/debug/moss-host ENOENT。原始/private/tmp/moss-r97-full.log/.exit保留，不重跑覆盖失败。不是本批输入测试失败，但不据此豁免完整回归要求。

后续只读核对该二进制已存在（17803048字节），选定cargo/rustc/moss-host进程未发现；历史ensureHostBinary在existsSync检查和spawn间仍有窗口，多个测试文件会共享target构建。然而本轮没有unlink/relink时间证据，不能把并发构建写成已确证根因，不能宣称历史74/76已闭环。独立修复需要有因果证据的稳定产物所有权与保持原断言/预算/默认并发的完整回归，不加重试掩盖。未删未知临时目录或读取其数据。

本批以未验收实现检查点提交保留，相关通过不等于完整回归通过；未安装/未开放release。diff check通过，最终文档及普通push另报。无原生/T1嵌入依赖变化，复用89轮构建证据，不通过重复构建消除这次失败。原始首轮相关26项1个UTF8 EOF失败也保留。T1未整体验收，完整新版未交付、未安装，全目标缺项保持。
