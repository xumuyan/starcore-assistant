# SC-20261205-032 Rust 音频命令边界

北京时间：2026-12-05 09:34:14 +08:00（记录时间）。完整T0–T4/B1–B8范围不变；T1未整体验收，完整新版未交付/未安装。

Rust现有受限Request枚举新增configureaudio/audiobegin/audiochunk/audiocommit，保持deny_unknown_fields、会话身份与序号、65536字节行界限。模型路径只有enabled为true时接受绝对路径、4096 UTF16单位且无控制字符，关闭要求空路径。无自动路径发现、无磁盘模型读取、无权限申请。

audiobegin为3200–1536000字节且4对齐。audiochunk要求正安全请求ID、4对齐且小于1536000的偏移，规范base64、解码4–32768字节、样本Float32LE有限且abs≤2、offset+bytes不越总上限。自含解码不新增依赖；最后padding的空位bit必须为0，padding只允许最后组。原生层不知道本次声明总长度或当前偏移；精确连续顺序与末片长度仍由Node会话检验，不能将静态校验当作上传状态机。模型路径跨平台使用Rust Path::is_absolute，Windows整链仍未验收。

trace只新增四个固定命令名，不输出模型路径、PCM或标识；保持16条环形记录。所有请求继续通过现有Bridge校验和串行写入；未新增页面收音UI、发送协调器、ASR工厂或麦克风能力。默认audio: false；真实Rust→Node请求显式enabled也因缺工厂而失败，未读取合成路径。

验证：

- 初次cargo编译超过工具60s中断，进程检查未见cargo/rustc后续存活；继续使用已有编译缓存执行测试，不记首次成功。旧实现新增2项均失败，exit101，命令不被枚举识别。
- 首轮原生75/75、5.24s/0；追加真实bridge默认拒绝与trace不泄漏测试后77/77、5.85s/0。涵盖最大32KiB分片、非法长度/未知字段/相对路径/控制字符/请求ID/base64非规范padding/NaN/Infinity/振幅3/偏移越界。真实Node受管子进程配置失败后优雅关闭并独立重取lease；不是有效模型推理/原生free/真实麦克风验收。
- debug构建2m41s/0，实际合成WebView两轮PASS/T1_RECOVERY_SOURCE_UNCHANGED/0，mac非安装构建exit0（--ui-only --no-install）。相关228/228、3555.401167ms/0；完整npm test默认并发/原截止2062/2062、301913.882209ms/0，无失败/取消/跳过。最终文档与diff检查按实际结果核对。此前Node分帧71/71和最大47片真实pipe摘要一致证据复用；该证据不扩展为Rust整链音频成功。

全目标遗留：页面发送/真实采集、受信原生ASR与模型打包、唤醒/连续对话/声音/字幕/右Ctrl跨应用听写、Codex原聊天/浏览器执行器/默认Beam/微信付款手机、真实配置加密历史迁移/备份回滚/生产单消费者、多屏DPI/焦点穿透/Spaces睡眠/可访问性、永久阻塞/总资源/断电、许可持久源码分发/来源签名公证更新信任/macOS安装回滚/Windows独立构建真机。codex: false、bundled runtime not available、platform isolation not implemented继续保留。145回归18项失败和中断原因未闭环；146完整2061/2061通过不解释历史失败。

没有读取原.local/、真实模型/音频/配置；没有安装或替换现用沐言，没有启用微信，没有付费调用或实际浏览器启动。

对应Git提交：本条所在提交，feat: [SC-20261205-032] validate native audio upload commands。普通push及独立远端以实际结果为准。
