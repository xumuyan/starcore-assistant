# 本地识别模型

本目录仅存放用户显式提供的本地模型，`*.gguf` 不提交 Git、不随应用自动分发。当前使用 Qwen3-ASR-0.6B-Q8_0.gguf；旧模型位置保留，项目副本不修改旧应用配置。模型存在不代表授权/来源或分发许可已验收。

显式验证（macOS ARM64、Node 24，音频为 Float32LE mono 16k WAV，0.05–24秒）：

```sh
node desktop/check-real-asr.mjs "$PWD/models/Qwen3-ASR-0.6B-Q8_0.gguf" /absolute/test.wav '测试音频的预期文字'
```

脚本临时打包真实LocalASR及依赖，比较识别结果（忽略标点/空白），只输出成功事实、后端和耗时，不记录音频/识别原文；失败退出1。不会搜索模型、启动旧host、录音或播放。合成音频验证不代替真实麦克风、Node上传、页面DOM/ACK和设备验收。
