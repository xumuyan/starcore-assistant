# SC-20261203-002 隔离文本页面与提交ACK

T1已启动、未验收，完整目标未完成。本批未安装、未联网、未读取旧历史/配置，保留原唤醒语音/听写/项目/Codex/微信/浏览器与macOS/Windows完整交付范围。

设置页显式启用通信后才出现隔离文本区，仍需显式打开隔离会话。只使用已授权sidecar_session_open/sidecar_request；文本、取消、单IPC在途、单事件展示等待、精准对象身份ACK、dispose失效及有界32条消息展示。React useLayoutEffect在匹配revision的文本DOM提交后ACK；不是物理看见、绘制帧或用户阅读确认。未接入生产历史页面。会话打开后禁用旧PING/SERVICE_CHECK，避免旧协议破坏升级会话；停止通信卸载controller并抑制迟到发布，不在组件卸载时偷偷停止生产服务。

首次实际WebView检查在第一轮ping后FAIL；临时原生仅记录打开/回执数量诊断没有看到会话打开，确认页面按钮提交先于被动effect初始化controller。将初始化改为layout effect，临时原生诊断已完整撤回，原生文件无diff。最终实际WebView两轮均完成打开、合成文本输入、提交、用户/助手消息非空展示、completed与queued=0、停止回收，退出status0。仍使用原20秒/30秒期限，不能以原启停标记替代业务检查：runSidecarSelfCheck必须每轮等待runRequestSelfCheck成功才停止/完成。新增测试验证任一业务检查失败不finish。ACTIVE_EXIT回归通过，不代表在途网络退出。

相关29/29、完整npm test 1018/1018、Tauri debug构建通过、git diff --check通过。受控模拟覆盖重复提交、错会话、dispose迟到、ACK精确对象、取消保留槽。真实WebView取消竞争/实际网络drain、物理键盘/视觉/辅助功能均未验收；当前取消在另一个IPC在途时拒绝，并无无限命令排队。关闭页面不等于取消数据库历史。

下一步解决业务取消完成竞争和保留/恢复生命周期，再按旧配置兼容与显式启用原则接真实聊天配置/网络、唤醒语音、右Ctrl听写、加密历史设置/迁移回滚、项目/Codex/提醒与浏览器，补全矩阵及macOS正式捆绑分发/Windows真机。缺少用户权限/凭据/正式签名或目标设备的验收必须明确阻塞，不能模拟替代。
