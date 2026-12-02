# SC-20261202-003 原生隔离请求接线

T1已启动、未验收；完整目标未完成。本批未安装，不开放网络、音频、旧数据或Codex。接续81eaf3526598f5740d65326e788422c4780f7638的真实Node请求入口，新增settings-only的sidecar_session_open与sidecar_request Tauri命令及ACL。页面尚未接线，不能声称用户可用聊天或页面commit ACK已实现。

## 机制与验证范围

- Rust验证Node生成的会话ID，页面每次请求必须携带同一ID；重启后的旧页面请求在写入Node前被拒绝，不关闭或污染新会话。
- 命令使用带tag的严格Serde类型；仅text/poll/ack/cancel，没有路径、密钥或任意命令。文本按照UTF-16计数与UTF-8字节分别限制，安全整数身份拒绝越界。
- 读线程仍sync_channel(2)，默认128字节，只有成功升级才65536字节；首字节到达后读取升级状态，避免阻塞read之前采样旧模式导致第一条大响应误拒。原128字节超限测试与3秒等待、500ms停止均不修改。
- 回执使用严格结构、会话/序号校验、队列上限和按类型的事件字段白名单；错误或无效响应回收Session。非法本地身份/文本在写入前拒绝，合法会话保持运行。
- Rust真实集成验证：启动/升级/文本、重复poll、逐条ACK、两message、优雅停止、重启不同ID、旧ID cancel拒绝、新ID仍可poll与优雅停止、独立争锁成功。
- 注入真实Node坏响应检查超限与无效JSON结构失败关闭；Serde拒绝额外字段、未知操作及负数，UTF-16/安全整数边界检查。

## 实际结果与失败记录

第一次Rust新增断言发现Serde unit Poll变体接受额外字段，43项中1项失败；改为Poll空结构变体而不放松断言，最终45/45通过。相关Node24/24通过，Tauri debug构建通过。

原WebView runner首次返回通用T1_WEBVIEW_CHECK_FAILED，未提供底层状态，根因未定位；链式exit/Mac因此未执行。检查无残留精确探针进程后，用相同30秒界限采集两模式输出：均status0、signal null、无error，原两轮启停PASS及ACTIVE_EXIT PASS。后续通过不撤销前次失败，也不是新增业务页面验收。

完整回归与Mac非安装构建以本批operatelog最终实际结果为准。未进行物理输入、新业务页面、真实网络在途取消、整GUI SIGKILL、迁移、正式签名分发或Windows验收。下一批接默认关闭的隔离文本UI，必须实际commit后ACK与失效处理；然后推进真实配置聊天、语音、听写、历史设置/迁移、提醒及macOS/Windows交付，完整范围不缩减。
