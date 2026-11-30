# SC-20261130-004 存活Node退出与父进程失联

T1已启动、未验收。本批证明当前固定Node在空闲存活状态的整壳正常退出，以及独立Rust父进程SIGKILL后的退出/锁释放机制；不是进行中聊天/录音drain或整GUI被SIGKILL验收。

## 实现

新增`node desktop/check-sidecar-webview.mjs --exit`，要求原生同时显式`--sidecar-self-check --sidecar-exit-check`，其余默认关闭与debug macOS/临时0700目录边界沿用上一批。页面通过实际按钮完成start/service/ping，不点停止；原生确认恰好三步成功、仅一次armed，页面再程序化激活原有退出按钮（probe_quit），没有替代退出路径或预先stop。

Bridge.shutdown现在返回真实停止结果；原有RunEvent::Exit调用shutdown后，自检才观察graceful、再次取锁、清理本次根目录并输出T1_ACTIVE_EXIT PASS。正常用户不输出检查标记；错误/超时/未armed/强制回收不能产生PASS。runner必须同时满足进程正常退出及三步、ARMED、PASS的完整固定序列；单独ARMED或旧自检PASS不够。该运行中Node的服务检查已完成并关闭数据库，退出时仍持消费锁但没有在途业务操作。

Rust新增独立owner_process_helper：真实Bridge启动Node、完成服务检查，回传仅子PID用于内核观察。测试在父子都存活时由独立争锁进程确认取锁失败，先注册macOS kqueue EVFILT_PROC/NOTE_EXIT，然后仅对自己spawn持有的Rust父进程Child执行kill/wait并确认SIGKILL。收到Node的内核退出通知后，独立进程取得同一锁，新的Bridge在原目录成功启动并再检查服务、正常关闭。不是只drop父句柄，不凭PID查询失败推断退出，不对孙进程PID发信号。孤儿进程由系统接管，测试观察退出，不声称自己wait回收了孤儿。测试helper只在显式测试环境运行，普通test调用无副作用。

## 实际验证

- 首次新增kqueue断言类型推导失败（child_pid as _），改为明确libc::uintptr_t并复制字段读取。
- 随后两次完整Rust并发运行分别出现旧锁重取断言失败：第一次isolation real_lock与separate_bridges，第二次real_child_lifecycle。没有改这些测试、延长时间或串行化；原因未确认，不将重跑通过视为根治。第三轮37/37；新增退出armed边界测试后38/38通过。锁并发稳定性仍有未解决风险，不能宣称已达生产稳定性。
- Tauri debug构建后实际WKWebView输出start/service/ping、T1_ACTIVE_EXIT ARMED、T1_ACTIVE_EXIT PASS，进程成功退出；使用真正Exit回调的结果，不是页面先stop。最终Rust38/38、相关83/83、完整npm test 993/993、Tauri debug构建、新退出WebView与原两轮WebView、原T0九点、build:mac:check及diff检查均通过。详细结果见operatelog。
- 全部数据使用原生新建临时根目录、测试Area；没有安装或替换已安装产品，没有网络聊天/麦克风/真实历史或权限变更。

## 限制与下一步

完整GUI进程SIGKILL、任务进行中退出/同步阻塞/网络/音频drain、自然睡眠、物理按钮/键盘、Windows与运行时分发仍未验收。独立父进程失联测试只覆盖当前固定无后代Node；将来代码若派生后代或保留管道/锁，需重新验证。当前错误/超时可保留该次临时目录，不扫描删除其他目录。

下一步优先定位并发锁重取偶发失败，保留原测试强度并建立可复现证据；消除生命周期稳定性阻碍后，再开放显式配置及带身份的取消/事件ACK，不接入真实凭据或用户库。
