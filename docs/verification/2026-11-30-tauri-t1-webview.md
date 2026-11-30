# SC-20261130-003 WebView端到端检查与停止结果

T1已启动、未验收。本批补充实际WKWebView内部按钮→Rust→真实Node→隔离服务→页面结果的自检，不是物理鼠标键盘、可见性/外观或生产业务验收。

## 新增行为

- 显式debug macOS `--sidecar-self-check`，不能与T0自检/诊断/自动显示页面模式混用；普通启动无自检目录或自动服务调用。仅settings URL带sidecarCheck=1，原T0九点入口不变。
- 原生用temp_dir下唯一新目录、0700、非递归独占create创建自检根目录；从不接受renderer目录参数、不复用已有对象，正常服务仍使用OS app-data。与原消费锁、fd3继承、固定Node bundle共用生产命令路径。
- 页面自检使用固定data-sidecar-command选择器调用自身实际Button.click，触发React onClick及实际invoke，不直接代替按钮请求；每步检查React提交后的revision/phase/stopOutcome、状态文本非空与按钮重新启用。两轮start/service/ping/stop覆盖关闭后重新启动。ref防止同一渲染周期重入，busy仍保留。
- 原生检查同时记录八次实际命令成功结果，严格次序，失败/乱序/重复完成不能PASS；stop必须graceful。完成入口需原生自检状态且实际settings caller，通过最后shutdown和再次取锁确认消费锁可释放，删除本次临时目录再退出。20秒原生watchdog、30秒外层超时，不增加原有自检超时；异常/超时可能留下该次临时目录，未自动扫描清理其他目录。
- Session.stop现在缓存实际回收结果：graceful=发送EOF后观察到成功退出；forced=已走kill/wait强制回收；exited=停止前已经退出或观察到非零退出；not-running=没有会话。幂等重调不改写第一次结果。Bridge在成功回收后移出Session，页面明确提示强制/异常不等于优雅关闭。graceful仅代表当前固定无网络服务协议的进程成功退出，不代表未来外部工具、语音或数据库同步都已验收。

## 实际验证

- Rust 35/35，真实子进程覆盖正常EOF、忽略EOF等待超时后强制回收、EOF后exit 2、重复stop保持同结果、无会话；自检进度要求完整序列/正常关闭/只完成一次。
- 新增Node自检逻辑和静态边界测试、原sidecar/T0自检相关16/16；完整含文档与回归最终计数见operatelog。
- Tauri debug构建通过。直接启动构建二进制：实际WKWebView两轮八步输出加T1_WEBVIEW_CHECK PASS，status=0、无signal/error；随后独立运行node desktop/check-sidecar-webview.mjs再次输出同样完整PASS。测试的是WebView内部程序化按钮，不是外部OS输入，无需绕过屏幕录制/辅助功能权限。
- 原T0九点自检PASS，npm run build:mac:check通过。没有安装或替换/重启已安装的旧沐言与探针，不改权限、launchd或真实历史。

## 失败与限制

首个Rust测试误引用非直接依赖serde_json编译失败，改为直接验证真实停止结果和完整进度状态机，不引入无关依赖。之后check-sidecar runner一轮返回101但未保留Cargo正文；直接Cargo 35/35通过。首轮WebView runner报告失败但无细节，直接执行和随后runner均通过，根因未定位，不冒充首轮通过。保留失败事实；没有延长超时、串行化原并发测试或降低断言。

尚未覆盖窗口实际可见/布局、Tab/Enter、真实点击、新按钮长时间运行、父进程SIGKILL/自然睡眠、真实网络/音频、Windows、签名运行时分发、旧新单消费者及数据迁移。自检只在持锁临时目录访问真实服务空历史；强制结果展示的逻辑有测试，未通过WebView人为卡死Node验收。退出前主动停完两轮，不等于带活动任务整壳退出验收。下一步优先补带活动服务的整壳退出/失联回收证据，再设计显式配置与带身份的取消/事件ACK，不直接接生产密钥或真实用户库。
