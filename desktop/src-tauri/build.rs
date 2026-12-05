fn main() {
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        for source in ["Microphone.swift","DictationAudio.swift","DictationRecorder.swift","DictationHotkey.swift","AssistantPlayback.swift"] {
            println!("cargo:rerun-if-changed=../../client/{source}");
        }
        println!("cargo:rerun-if-changed=../native/VoiceHelper.swift");
        println!("cargo:rerun-if-changed=../build-voice-helper.mjs");
        let status=std::process::Command::new("node").args(["../build-voice-helper.mjs","../../dist/desktop-probe/voice-helper"])
            .status().expect("Node native build runtime required");
        assert!(status.success(), "fixed voice helper build failed");
        println!("cargo:rerun-if-changed=../build-asr.mjs");
        let status=std::process::Command::new("node").args(["../build-asr.mjs","../../dist/desktop-probe/asr"])
            .status().expect("Node ASR build runtime required");
        assert!(status.success(), "fixed ASR resource build failed");
    }
    println!("cargo:rerun-if-changed=../sidecar");
    println!("cargo:rerun-if-changed=../history-query.mjs");
    println!("cargo:rerun-if-changed=../history-detail.mjs");
    println!("cargo:rerun-if-changed=../chat-configuration.mjs");
    println!("cargo:rerun-if-changed=../build-sidecar.mjs");
    println!("cargo:rerun-if-changed=../../src");
    println!("cargo:rerun-if-changed=../../package-lock.json");
    let output = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap()).join("service-sidecar.cjs");
    let status = std::process::Command::new("node").arg("../build-sidecar.mjs").arg(output)
        .status().expect("Node build runtime required");
    assert!(status.success(), "fixed sidecar bundle failed");
    let manifest = tauri_build::AppManifest::new().commands(&[
        "probe_snapshot",
        "probe_open",
        "probe_demo",
        "probe_hide",
        "probe_hotkey",
        "probe_quit",
        "voice_open", "voice_status", "voice_close", "voice_send", "voice_next", "voice_transfer",
        "sidecar_start",
        "sidecar_ping",
        "sidecar_service_check",
        "sidecar_stop", "sidecar_session_open", "sidecar_request",
        "sidecar_check_finish", "sidecar_check_renderer",
        "probe_check_ready",
        "probe_check_rendered",
        "probe_check",
        "probe_check_close",
        "probe_check_finish",
    ]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("bounded probe ACL build failed");
}
