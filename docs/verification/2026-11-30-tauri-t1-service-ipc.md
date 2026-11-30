# SC-20261130-002 固定本地服务检查链路

T1已启动、未验收。本批将上一批真实服务适配模块打包进受管Node；仅显式SERVICE_CHECK检查，不开放聊天正文、配置密钥、路径参数或音频指令。默认关闭，旧产品/真实数据/权限保持不动。

## 实现与边界

- Cargo build.rs调用仓库esbuild将固定入口及生产模块依赖打成CJS，嵌入OUT_DIR产物，不运行时导入用户目录脚本。依赖仅允许node:内置模块外置，产物上限100000字节，沿用固定--eval、env_clear、fd3租约、私有stdio；构建需要Node/esbuild，最终用户运行时仍待可信分发方案。旧bootstrap.cjs保留为纯传输回归fixture，不再是原生实际入口。
- settings独占ACL与实际caller验证新增sidecar_service_check；需要先显式启用通信。新按钮禁用并发点击，不自动调用业务服务。release仍拒绝启动，Windows隔离仍拒绝。
- SERVICE_CHECK n与PING共享会话内单调序号，输入/输出帧仍128字节。检查期间不接受第二条指令，错误/重放/超长/残帧退出2；同一进程可顺序多次检查，每次仅创建独立新会话。
- 真正执行createServiceAdapter.start → history → close。事件只投影为“未加载密钥、空目标、空历史、监听/播音关闭”等固定事实，未知事件导致失败；不转发设置、路径、文本、原始事件。只有close返回closed才发SERVICE_OK n CLOSED EMPTY OFF；Rust严格核对序号和全部事实后返回service-checked。回执不是通用事件ACK协议，不携带聊天内容，也不代表进程已退出。
- EOF或错误禁止新命令并等待当前operation/adapter.close，然后退出；Rust仍保留3秒响应期限和500ms退出宽限，超时kill/wait，锁持续到实际进程回收。forced retirement不称优雅drain；现有stop只报告进程已回收，不细分优雅/强制退出。500ms不是未来真实网络/语音任务的停止保证，正式任务接入前需扩展退休结果与取消协议。

## 验证证据

临时目录真实子进程测试覆盖启动前根目录为空、固定命令创建真实数据库、空历史关闭回执、之后PING、EOF退出、重放/并发/任意正文/超长/残帧拒绝、私有目录校验失败无成功回执、产物确定性与大小预算。EOF测试发送指令后立即结束输入，不保证操作恰在内部某一执行点收到EOF；异步drain机制另由上一批受控Promise覆盖。

Rust测试实际启动嵌入bundle，持有原生隔离锁，连续两次检查创建两个数据库，确认进程实际成功退出、另一进程可重新取锁；错误序号/READY替代CLOSED/非空事实均拒绝。31/31通过。相关Node/文档与完整回归最终计数见operatelog。

Tauri debug构建通过，原有九点T0原生自检（Boot/Bounded/History/Settings/Listening/Processing/Speaking/Dictation/Hidden）PASS；这些点不包含新增T1按钮，不能作为本批WKWebView端到端验收。build:mac:check通过，仅构建dist，未安装或替换旧沐言/现有验证壳。

初次check-sidecar返回status=101但未保留Cargo正文，原因未定位；直接Cargo重跑29/29与新增用例后runner31/31成功，不把初次失败写成通过。

## 下一步与未验收

下一步优先做新增按钮的WKWebView→Rust→Node全链路受控自检，并明确强制退休与优雅关闭的不同结果，再设计带会话/请求身份的配置、取消、事件ACK。当前未开放聊天正文，未做真实网络/语音、真实用户库迁移、GUI父进程崩溃/自然睡眠、Windows真机与签名运行时分发验收。检查会留下新会话目录，不自动删除历史；一般清理/保留策略未实现。该构建不等于T1完整验收或生产可用。
