# 固定资源 ASR 接线（SC-20261205-053）

默认升级请求会话在 Rust 提供 MOSS_ASR_ENTRY 时注入 createBundledASR；无资源路径保持原禁用行为。构造不加载模型，不启用麦克风。显式 configureaudio/configuredictation 才调用 LocalASR。模型仍必须用户显式配置，本批未读私人模型。

build-asr.mjs 仅支持 macOS ARM64，核对四个安装包版本与 lock，打包 LocalASR/transcribe-cpp JavaScript；替换依赖加载缝为相邻 koffi.node 与固定 dylib。禁止 TRANSCRIBE_LIBRARY、开发树、NODE_PATH 回退。暂存第三方许可证。Cargo 构建与 macOS bundle resources 接线。Rust 检查固定 Resources/asr 文件的类型、当前 UID、非链接、不可组/全局写和大小，再注入私有子进程；这不是发布者身份或来源证明，不是 sandbox。

测试区分：合成模块验证懒加载、延迟构造持有至 dispose、失败无回退；真实暂存资源在无 node_modules 临时目录导入，真实原生库拒绝显式不存在模型，不代表有效模型识别。原生资源测试拒绝缺失/链接/可写文件。未执行真实 PCM→Node→有效模型→DOM/ACK、Tauri invoke、新 WebView 或设备验收。

首次专项14/14通过。首次完整2144/2143pass/1fail，原禁用事件断言失败；通过无资源时不注入工厂恢复旧行为，未削弱原断言。首次 Debug/native 因 Rust 内层属性顺序失败，修正声明位置。第二完整2144/2143pass/1cancel，最大行恢复15014.995959ms触发15秒截止；不放宽截止/并发，不宣称定位根因。最终结果见 operatelog.md。

两项完整目标不变且未交付，T1未整体验收。主页面沐言唤醒/识别/回答/播放/字幕/继续/停止、右Ctrl/Esc安全跨应用插入和完整复制回退、整体取消时延、正常权限设备验收与原功能现场回归仍待完成。未替换 MuYan.app，未录音播放、启用热键或变更权限；微信停用保持。分发签名、有效模型授权和完整 build-input/source attestation 尚未验收。

最终核对：初始无效模型测试过宽，实际先因 transcribe-cpp 运行时 require("../package.json") 失败，不能作为真实原生加载证据。构建插件改为从锁定版本生成 version 模块，并收紧断言到原生 loading model/file not found/status 3；修正后专项5/5、完整2145/2145、224100.871166ms/0。第三完整2145/2144pass/1fail为license-whitespace子进程status null，单项复核通过但原因未定位；另一次完整被中断、无最终结果。所有失败保留。修正版native94/94、5.61s/0，Debug成功；此前mac非安装成功。日志/private/tmp/moss-r170-*。未执行打包后实际Tauri invoke或有效模型/设备验收。
