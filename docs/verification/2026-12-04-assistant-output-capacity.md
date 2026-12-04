# SC-20261204-067 有界协议输出写入

北京时间2026-12-04 20:45:33 +08:00读取专项结果。起点df3d9b657dc8d1e1e816abd52e575139611b3e4d/跟踪干净/原.local/。根规则PLAN/log及src/test/test-helpers/docs嵌套规则检查。选定cargo/rustc/moss-host/git-remote无匹配，不泛化为所有进程。101轮23/1526/163原始exit0与push0复用，最终文档465.575667ms区别正文532.108042ms。不重复既有成功操作。首次实时ls-remote低速10s超时，不能记为本轮远端通过，历史成功不替代新查询。

## 字节准入

host原emit忽略write背压，无限写入可累积。新增createAssistantOutputBudget默认32 MiB；JSON+newline按UTF8字节计量，未完成write callback的pending与stream.writableLength取max（不重复相加），预约在write前，callback一次释放；同步写异常/回调错误/序列化错误或超限永久停止writer，调用一次onFailure。已满时不再serialize；序列化后重查剩余容量以防重入。write返回false代表背压，不伪称write失败，允许在固定上限内继续。无额外队列、无重试、无丢弃后恢复到同一连接。

host失败路径设置outputFailed并沿用shutdown：停止准入、取消、等待pending/dictation、释放ASR和存储、finish已接纳stdout，exit1。32MiB容纳现有最多20MiB音频的base64+JSON，但多个未settle大事件可能超限。超限不代表业务rollback，写回调不是父ACK/paint/阅读。单次JSON.stringify仍有瞬时分配；不是总heap/RSS、内核管道或所有生产者/直接stdout写入的资源上限。永久阻塞write仍可使finish无限等待，不引入未经验证的强杀期限。

## 失败与修复证据

五项单元验证UTF8 emoji+newline准确计数/满额只一次失败/回调重复不会双释放/已停止不重开；settle后可复用与已有writableLength；同步重入预约；序列化BigInt、同步throw undefined和回调错误；非法limit。

真实host测试复用真实LocalASR exclusive队列/SQLite以及合成ASR gate+IPC；只用hook把本模块预算改为2048，显式targets生产3个1024字符合成事件并阻塞实际stdout._write。要求实际writableLength≤2048、只有一个fixture-output最终落入父stdout，cancel一次、ASR未settle前不释放/退出；release后settled→ASRdisposed→memoryclosed、child1/signalnull。并非自然OS管道拥堵，IPC保活不是无IPC证据。4s watchdog/test5s/3s poll/65536byte总输出预算未改变。

初始旧实现2/2失败、278.431083ms/1，原始r102-repro保留；随后三次相关检查各25total/23pass/2fail，r102-related、related-final、related-corrected.log/.exit保留。第一、二次因configure内部targets过早触发拥堵而在等待fixture-load时超时，第一次曾误判预算过小并临时改8192（并未解决）；第三次修复targets只在显式命令触发但String.replace只恢复注释2048，实际limit仍8192，字节断言失败。随后replaceAll恢复实际2048，生产32MiB不变，不靠增预算解决。

修正targets后的受控旧host对照2/2失败、282.422833ms/1，r102-repro-corrected.log/.exit；暂时git show HEAD还原仅host，finally逐字节恢复修改版。该对照时hook尚8192，但旧host无writer导入所以不会读取hook预算，失败断言仍为实际writableLength≤2048，旧实现实际写3条。不得把初始不完善夹具称为纯业务缺陷证明。

最终相关25/25、1266.405ms/exit0（budget5+host2+finish4+broken2+pending2+input4+drain3+cancel3），r102-related-pass.log/.exit。无真实模型/音频/私钥或外网服务调用，未读.local/。完整回归/文档后记。

## 验收边界

本批修改host及独立writer，不改原生或T1嵌入服务依赖，复用89轮debug/WebView及已有native构建证据，不重复应用构建安装。完整npm可包含Rust构建。不解决输出永不settle、构造期emit/shutdown初始化顺序、stderr drain、总字节资源、父进程强杀策略；自然阻塞与真实音频需另验。历史97/74/76原因继续未闭环。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第102轮最终实际结果

北京时间2026-12-04 20:48:44 +08:00读取完整回归结果。相关25/25（1266.405ms/0），文档164/164（702.136834ms/0）。完整默认并发npm test 1534/1534、110372.277792ms/exit0，无失败取消跳过；/private/tmp/moss-r102-full.log/.exit保留。三次夹具失败和两次负向保留，不靠增预算/重试/降低并发通过；修正fixture后仅运行一次完整回归。完整回归含Rust构建，不重复应用构建或安装。

仅协议writer未完成字节有界，不是总资源/自然管道拥堵/有效ASR/整壳真实业务验收，全目标与历史97/74/76缺口保留。diff check通过，最终文档和普通push/独立远端另报。首次实时远端超时仍保留；无新goal_verdict调用/验收登记。
