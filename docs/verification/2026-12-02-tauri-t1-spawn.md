# SC-20261202-001 macOS受管spawn与租约边界

## 目标与范围

继续完整新版目标，而不是将生命周期修复等同于全部交付。T1已启动、未验收。旧沐言、安装探针、真实配置、数据库、权限、微信与Codex服务均未改动；本批未安装。下一批继续服务请求身份/取消/事件确认及异常退出，再推进真实聊天、语音、听写、数据兼容、macOS交付和Windows。

## 实现

- 新增仅macOS编译的`sidecar_process.rs`：非PATH搜索的`posix_spawn`，固定`--eval`，显式环境（隔离时只有HOME/TMPDIR），无shell、无用户态pre_exec。
- `POSIX_SPAWN_CLOEXEC_DEFAULT`配合file actions，只映射0/1/2和有租约时的3。源fd用`F_DUPFD_CLOEXEC`提升到4以上以避免低fd冲突；以已验证的目录fd执行fchdir，不重新从renderer路径打开。 stdin/stdout改为CLOEXEC UnixStream对，Node真实服务已验证兼容；stderr仍丢弃。
- RAII销毁spawn attributes/actions与端点；失败不遗留子进程。成功后保存真实PID，waitpid精确等待该PID、处理EINTR、缓存退出状态；kill先查询，已回收PID不再发送信号。Session构造失败时Child Drop负责kill/wait兜底。
- 原生产pre_exec已移除；旧独立诊断夹具仍故意使用pre_exec，以保留通用fork继承反例。非macOS继续在隔离入口拒绝启动，不声称Windows已支持。
- 新增进程内读写边界：每次受管spawn持共享读锁，仅覆盖准备/系统spawn/返回时临时源fd销毁；多个spawn仍可并发。租约取得和父端close持写锁，避免在另一个受管spawn短暂引用父描述符表时drop→立即重取。原flock仍为进程间排他锁；没有LOCK_UN、删除锁、重试、延长协议/停止超时或把测试改成串行。
- 独立争锁/owner/诊断启动辅助进程同样遵守该进程内边界；子进程运行、wait和原并发测试不持该读锁。刻意暂停的HeldFork不加入边界，继续证明外部不受管fork不被本方案消除。

## 遇到的失败与证据边界

仅替换posix_spawn的版本：首轮40/40、新测试后42/42；重复验证前四轮42/42，第五轮40/42，旧real_child_lifecycle与separate_bridges仍失败。因此仅限制exec后的继承不足以交付稳定性修复。

两次临时失败采样分别在第5轮和第6轮复现（旧real_lock与real_child_lifecycle）；一次lsof没有返回持有者，未在此基础上声称无进程持有，也未提交原始采样。临时采样已移除并恢复原断言。无法从这些采样唯一推断每次历史失败的内核持有者。

读写边界加入后，保持原cargo默认并发连续10轮42/42通过。新增独立夹具验证两个spawn读锁可同时持有、写锁被排除、父租约drop在读锁释放前无法完成、释放后同进程及独立进程可争锁。该夹具单独50ms负向等待和3秒完成期限，不改变已有测试超时。

这是一项有机制约束与回归证据的修复，不是“证明再无竞态”：不受管第三方fork、spawn syscall异常挂起、任意后代持fd、整GUI SIGKILL及真实网络/音频在途drain仍需独立验证。不得把多轮全绿推断为全产品稳定性验收。

## 新增/保留验证

1. 两个真实Node同时运行：第二个枚举fd，拒绝继承第一个消费锁、stdin端点或故意清除CLOEXEC的无关文件；第二个持续存活时第一个Graceful退出，立即独立争锁成功，第二个仍可PING并Graceful关闭。
2. 不可执行文件、无效可执行格式、NUL脚本均拒绝；取得的租约可立即被独立进程重取。
3. 原38项及旧fork诊断保留：父端句柄丢失仍持锁、独立父SIGKILL/内核观察Node退出、空服务数据库关闭回执、失败/超时/停止结果/重复启动等。
4. 实际WKWebView原两轮start/service/ping/stop PASS；存活空闲Node下原退出按钮触发RunEvent::Exit的ACTIVE_EXIT PASS；原T0九检查点PASS。不是物理输入或真实音频验收。
5. 完整Node回归、最终Rust与Mac构建结果以operatelog实际记录为准；没有签名公证/安装或用户真实数据迁移。
