# SC-20261204-011 原生启动清单校验

## 起点和实现

起点b1808a6cf09132796d70d33455d1a8bfed9b7b42，跟踪干净仅原.local/，规则计划日志已读无嵌套规则。核实独立audit1228/1228、65378.240334ms；首次20秒远端查询ETIMEDOUT，没有重复上轮推送/构建/自检。无本任务探针/编译器/Git远程残留。

新增runtime_manifest.rs并接入包内development_runtime，在Node/LICENSE全量hash之前验证固定manifest.json。O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC打开描述符、普通非空且≤4096字节、最多读取4097以检测增长、stat长度不符拒绝。serde直接反序列化deny_unknown_fields结构体，重复/未知/缺失字段拒绝，严格UTF-8/JSON/BOM/孤立代理/尾随对象拒绝；所有字段与固定版本平台归档hash/checksums及offline-staged-only/false标记一致。不把manifest变为路径输入或执行授权。

原生接受字段重排/JSON空白，离线工具仍要求字段顺序；这是明确的解析策略差异，不宣称完全相同语法。空白4096通过/4097拒绝，原3s IPC/500ms stop/4s DOM/30s WebView不变。默认关闭、settings授权和release拒绝不变，外部开发模式行为不变。

启动时仍不校验整包签名或Info.plist身份；manifest声明不是产品签名/公证，整包信任策略和产品许可仍未完成。末级链接检查不防包外祖先或恶意同账户验证后交换；阻塞I/O不是硬截止。不自动安装/服务/网络，不读取生产配置或聊天数据。

## 实际验证

- /tmp/moss-r43-related.log：14/14、279.441542ms，Node固定清单与Rust EXPECTED逐字段一致、读取边界/顺序接线守卫。
- /tmp/moss-r43-rust.log：65/65、4.90s，包括每字段null/缺失/重复、版本/平台/接受状态/布尔变更拒绝；重排接受；UTF-8/BOM/JSON/4096边界；真实末级链接、FIFO无writer、目录、空文件拒绝且源不变。原真实子进程测试保留。
- /tmp/moss-r43-build.log：本批修改后构建封装成功/private/tmp/moss-runtime-package-KkaP1O；不是重复上轮包。build.json dirty=true/Git起点b1808a6不是最终提交或完整供应链证明。
- /tmp/moss-r43-webview.log：删除MOSS_T1_NODE，仅MOSS_T1_BUNDLED=1，新包两轮start/service/ping/stop及T1_RECOVERY_SOURCE_UNCHANGED/T1_WEBVIEW_CHECK PASS，status0无signal/error，原30秒守卫。运行前后Node/清单/许可证/整包严格签名hash不变；仅debug隔离链路。
- /tmp/moss-r43-reject.log：实际新包临时副本版本修改、重复schema、4097字节、非法UTF8、末级链接、缺失清单，主程序均非零退出且无T1_WEBVIEW_STEP；无新check root，源hash不变，拥有副本已删。不是用整包外部检查代替原生拒绝。
- /tmp/moss-r43-mac.log：build:mac:check通过、APP_BUILT，仅dist未安装；无全局工具链/权限/配置变化。
- 完整回归另记。

## 全部目标仍保留

T1未整体验收、完整新版未交付、未安装。release仍bundled runtime not available，启动时整包信任、产品签名公证完整依赖许可，旧配置加密历史迁移回滚/生产单消费者、后台稳定功耗异常I/O退出残留历史ENOENT恢复/WAL/播放、真实聊天唤醒连续ASR播报恢复监听/右Ctrl听写写入复制Esc焦点权限互斥、历史设置既有项目Codex原聊天交接微信默认Beam受限浏览器语音、参考动效托盘穿透多DPI/Spaces睡眠、付款页面手机实收焦点、macOS正式授权安装回滚Windows构建打包真机全部仍待验收；不恢复取消面板，不以本批PASS抹去历史失败。

- 最终回归：完整/tmp/moss-r43-full.log1230/1230通过、0失败/取消/跳过、68527.286ms；相关含文档121/121、546.010458ms。最大行authenticate3322/complete11816ms、worker online133/receipt8001/exit8034ms；sqlite50012/1103ms、crypto250000/1536ms、yield910/3186ms；8秒sample ELU active7873ms与CPU user819/system42ms不可混称，不代表历史间歇根因修复。
