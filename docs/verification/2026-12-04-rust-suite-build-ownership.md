# SC-20261204-063 Rust生命周期测试独占构建目录

北京时间2026-12-04 19:53:14 +08:00读取专项结果。起点ed9ab096a80eda227a75cbe34e07761f7d19d816跟踪干净/原.local/；根规则PLAN/log与test/test-helpers嵌套规则核对。选定cargo/rustc/moss-host/git-remote进程未发现，不泛化为所有进程已清理。97轮7/27/159原始日志及exit0复用，最终文档593.55775ms（此前569.269375ms亦通过）；完整1499项1498通过/1失败78006.167167ms/exit1与原始push0核对保留。实时ls-remote发生10s低速超时，未把旧push冒充当前远端确认。未重复97轮成功检查/推送，未读.local/。

## 故障证据与边界

97轮失败test/rust-chat-lifecycle.test.mjs的cancel then immediate text: stale success cannot release the new busy owner在spawn共享rust-host/target/debug/moss-host时ENOENT。现有ensureHostBinary先existsSync再spawn，中间可发生路径删除/替换；多个Rust测试文件向共享target构建。仅确认代码存在该窗口，缺少97轮实际unlink/relink时序，不能认定并发Cargo重链接为历史根因。原helper注释的确定性描述不是本轮因果证据。

受控测试在临时目录复制/bin/echo为合成可执行文件，原ensureHostBinary返回后主动删除共享路径，spawnSync返回ENOENT；独占target中的独立副本仍可启动，status0/signalnull/stdout synthetic。3s预算、无启动重试。证明检查与启动间的路径窗口，不是实际Cargo重链接复现或历史失败重演，Windows此POSIX fixture显式skip。

## 修改

新增test-helpers/isolated-rust-build.mjs：每次mkdtemp唯一target，用cargo build --quiet --locked --target-dir显式构建，原300000ms预算不变；命令成功还须预期host是文件。失败尝试清理一次，保留原错误包括throw undefined，无重试；close只删除自身目录、maxRetries0、成功后幂等。清理失败可留残留，不保证SIGKILL清理。整个target使用独占目录而非在共享build结束后再复制，避免build返回与复制之间再次遇到共享路径变化。没有跨suite串行锁，没有全局环境修改。

仅test/rust-chat-lifecycle.test.mjs接入：suite before独立build后将host设为该路径，suite after清理；保留MOSS_LIFECYCLE_TEST_HOST显式外部路径，不复制/删除外部目标。移除该suite原ensureHostBinary轮询，不增加启动重试。既有聊天/取消/播放/听写断言、HTTP等待预算与测试默认并发保持。其他Rust suite尚用共享target，不能宣称全仓库构建竞态已清除。外部override稳定性由调用方负责，现有suite子进程异常清理不足不在此批完整解决。

四项helper测试覆盖两个owner路径不同、原预算/locked参数、互不删除、幂等close、构建失败原falsy异常/只执行一次/清理、无产物拒绝、受控路径消失的真实可执行文件实验。前三项build命令用受控函数，不证明Rust编译；真实Rust生命周期专项另行执行。

## 实际结果

相关28/28（前三项helper+实际Rust生命周期25项），51258.790792ms/exit0，实际使用独占target冷构建、合成HTTP与隔离HOME/SQLite；不是供应商/真实用户数据/整壳验收。追加所有权实验后helper4/4、121.905666ms/exit0。原始/private/tmp/moss-r98-related.log/.exit、moss-r98-ownership.log/.exit保留。没有重跑未改成功的生命周期专项；新完整默认并发回归/文档结果后记。

无原生生产源码或T1嵌入依赖变化，不重复macOS应用构建/安装；复用89轮debug/WebView与既有native检查，不以其替代本批实际Rust冷构建。独占target增加编译时间/磁盘，源码构建可用性不是正式分发可复现性或供应链认可。历史97/74/76失败继续保留，不因本批绿色抹除。T0–T4/B1–B8完整桌面参考视觉/真实唤醒连续对话声音字幕听写/真实迁移备份回滚生产单消费者/Codex原聊天交接默认Beam受限浏览器微信付款手机/历史74与76失败闭环长期稳定性保留断电/完整许可持久源码最终来源签名公证更新信任/macOS安装Windows独立构建封装真机全目标保留。新壳audio: false、codex: false，release仍拒绝bundled runtime not available。T1未整体验收，完整新版未交付、未安装。

### 第98轮最终实际结果

北京时间2026-12-04 19:57:19 +08:00读取结果。实际Rust相关28/28（51258.790792ms/0）、追加所有权4/4（121.905666ms/0）、文档160/160（663.463917ms/0）；完整默认并发npm test 1504/1504、148698.671791ms/exit0，无失败取消跳过。原始/private/tmp/moss-r98-full.log/.exit保留。未调整并发/业务预算或重跑未改成功测试，本轮包含独占target冷构建，耗时增加。97轮1499项1失败和首次UTF8失败继续保留，不能以本轮绿色确证历史relink根因；74/76亦未闭环。

本批仅测试构建目录所有权变化，生产Rust/Swift/T1嵌入源未改，未安装，未读.local/或真实配置。完整目标仍未验收：audio/codex未接通，release关闭，T1未整体验收，完整新版未交付、未安装。diff check通过，最终文档及普通push/独立远端核对另报；起点实时远端查询失败已记录，不伪造成功。
