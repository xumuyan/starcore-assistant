# SC-20261205-045 工具链选择和构建诊断

独立第8轮原始日志：/private/tmp/moss-round8-full.log完整2116/2064pass/52fail/exit1，包含stable-aarch64-apple-darwin missing manifest。/private/tmp/moss-round8-mac.log退出0但rust-objcopy SIGABRT/libLLVM.dylib无法加载。该记录不得被044成功日志覆盖；不能据此将全部52项都归因。实际执行已复现安装路径rust-objcopy --version的同样loader错误，顶层toolchain/lib/libLLVM.dylib存在而工具查找rustlib/target/lib失败；不修改用户安装、不补私有软链、不更改全局stable。

新增仓库rust-toolchain.toml固定1.100.0/minimal（沿用既有明确工作环境），使不带RUSTUP_TOOLCHAIN的仓库cargo也选正确版本；不自动rustup安装/更新，不绕过缺失工具链。用户显式RUSTUP_TOOLCHAIN覆盖仍优先，测试仍需要Node PATH及MOSS_T1_NODE。

mac构建Rust宿主使用可测试诊断包装：release --locked/300s；CARGO_PROFILE_RELEASE_STRIP=none保留符号，不调用此安装损坏的strip工具。这是保留符号的明确构建策略而非修好工具链或分发验收。捕获并转发stdout/stderr，非0失败；退出0但包含rust-objcopy/stripping debug info/Library not loaded/missing manifest/error诊断也失败，不再冒充干净构建。普通unused警告不误判。旧Node默认和不安装行为保留。

相关3/3、422.430083ms/0，合成失败诊断验证exit0异常不会通过、非0失败、普通警告通过、locked及300s参数保持；HUD-only不进入原生构建。完整回归和实际mac构建待结束记录。原生语音相关成功操作不重复。

044发布恢复：检查无遗留git进程，远端确认acda9c9后普通补推成功，ls-remote精确2384896b13ca7498130d83c65c01da906b3c7926，未强推/重写历史。

完整两功能仍未完成：未Tauri命令/包内helper/ASR模型/正式页面音频和跨应用插入复制回退；沐言唤醒回答播放字幕继续停止及真实收音/播放/右Ctrl/Esc/跨应用未验收。T1未整体验收。本批是交付阻碍修复，不缩小两功能范围，不拿构建/合成替代设备验收。生产MuYan.app/.local/私人模型配置未读未改，微信保持停用。

实际续验：中断后确认原进程仍运行，未重复启动。首轮完整2119/2106pass/13fail/0cancel/291212.096542ms/exit1；未与构建并行复核2119/2118pass/1fail/0cancel/175448.217042ms/exit1。剩余失败native vendor在仓库外临时项目执行cargo，仓库toolchain文件不适用，仍选损坏stable；因此仓库固定版本不代表所有临时项目测试无需显式RUSTUP_TOOLCHAIN。首轮另外12项根因未闭环，不能仅归因并行负载。mac实际构建exit0，输出RUST_HOST_READY/APP_BUILT且未objcopy/LLVM错误，未安装。显式RUSTUP_TOOLCHAIN=1.100.0完整回归另行记录，保留以上失败。

最终显式环境完整2119/2119、204098.003167ms/exit0，无fail/cancel/skip。包含诊断合成测试故意输出的坏工具链文字，须区分测试构造输出与真实构建日志；真实mac日志无此异常。文档219/219、2577.633167ms/0；git diff --check通过。没有改变测试截止/并发/原断言；历史失败不因绿复核闭环。
