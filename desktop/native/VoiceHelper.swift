import AppKit
import AVFoundation

// Explicit stdio child. No legacy application startup, stores, model discovery or startup permissions.
final class VoiceHelper: NSObject, AVSpeechSynthesizerDelegate {
    var microphone = Microphone()
    let recorder = DictationRecorder()
    let hotkey = DictationHotkey()
    let speech = AVSpeechSynthesizer()
    var playback = AssistantPlayback()
    var id: String?
    var speakingID: String?
    var mode: String?
    var exiting = false
    func emit(_ event: [String: Any]) {
        guard !exiting, let data = try? JSONSerialization.data(withJSONObject: event) else { return }
        // One main-thread writer. Chunk frames stay below the existing wire budget.
        let frame = data + Data([10])
        let count = frame.withUnsafeBytes { Darwin.write(STDOUT_FILENO, $0.baseAddress, frame.count) }
        // Backpressure/partial writes retire the stream; never block an event tap.
        if count != frame.count { shutdown(2) }
    }
    func event(_ type: String, _ fields: [String: Any] = [:]) {
        var value = fields; value["type"] = type
        if let id { value["id"] = id }
        emit(value)
    }
    override init() {
        super.init()
        speech.delegate = self
        microphone.onSegment = { [weak self] data in self?.sendAudio(data) }
        microphone.onError = { [weak self] _ in self?.fail() }
        recorder.onError = { [weak self] _ in self?.fail() }
        recorder.onLimit = { [weak self] in self?.finishRecording() }
        hotkey.isActive = { [weak self] in self?.id != nil }
        hotkey.onToggle = { [weak self] in self?.event("toggle") }
        hotkey.onCancel = { [weak self] in self?.stop() }
        hotkey.onFailure = { [weak self] _ in self?.event("error", ["code":"hotkey-unavailable"]) }
    }
    func sendAudio(_ data: Data) {
        guard id != nil, !data.isEmpty, data.count <= 1_536_000, data.count % 4 == 0 else { return }
        event("audioBegin", ["bytes":data.count])
        for offset in stride(from: 0, to: data.count, by: 32768) {
            event("audioChunk", ["offset":offset, "data":data.subdata(in: offset..<min(offset+32768,data.count)).base64EncodedString()])
        }
        event("audioEnd")
    }
    func finishRecording() {
        guard mode == "dictation", id != nil else { event("error", ["code":"not-recording"]); return }
        let recording = recorder.finish(); mode = nil
        guard recording.voiced else { event("silence"); return }
        for (index, data) in recording.chunks.enumerated() {
            event("segment", ["index":index]); sendAudio(data)
        }
        event("recordingEnded", ["count":recording.chunks.count])
    }
    func stop() {
        microphone.onSegment = nil; microphone.stop(); recorder.cancel(); mode = nil
        playback.stop(); speakingID = nil; speech.stopSpeaking(at: .immediate)
        event("cancelled"); id = nil
    }
    func fail() { event("error", ["code":"capture-failed"]); stop() }
    func shutdown(_ code: Int32 = 0) {
        guard !exiting else { return }; exiting = true
        stop(); hotkey.stop(); exit(code)
    }
    func handle(_ value: [String: Any]) {
        guard let type = value["type"] as? String else { event("error", ["code":"invalid-command"]); return }
        let fields: [String: Set<String>] = ["status":["type"],"start":["type","id","mode"],"finish":["type"],"stop":["type"],"hotkeys":["type","enabled"],"speak":["type","id","text"],"close":["type"]]
        guard let keys = fields[type], Set(value.keys) == keys else { event("error", ["code":"invalid-command"]); return }
        switch type {
        case "status": emit(["type":"status","microphone":AVCaptureDevice.authorizationStatus(for:.audio) == .authorized,"active":id != nil])
        case "start":
            guard id == nil, let next = value["id"] as? String, UUID(uuidString:next) != nil,
                  let requested = value["mode"] as? String, ["conversation","dictation"].contains(requested),
                  AVCaptureDevice.authorizationStatus(for:.audio) == .authorized else { event("error", ["code":"capture-unavailable"]); return }
            id = next; mode = requested
            microphone = Microphone()
            microphone.onSegment = { [weak self] data in self?.sendAudio(data) }
            do { if requested == "dictation" { try recorder.begin() } else { try microphone.start() }; event("recording") }
            catch { fail() }
        case "finish": finishRecording()
        case "stop": stop()
        case "hotkeys":
            guard let enabled = value["enabled"] as? Bool else { event("error", ["code":"invalid-command"]); return }
            let accepted = hotkey.configure(enabled:enabled,preset:"right-control")
            event("hotkeys", ["enabled":accepted && enabled])
        case "speak":
            guard id == nil, let next = value["id"] as? String, UUID(uuidString:next) != nil,
                  let text = value["text"] as? String, !text.isEmpty, text.utf16.count <= 8000, text.utf8.count <= 24000 else { event("error", ["code":"playback-unavailable"]); return }
            id = next; speakingID = next
            let utterance = AVSpeechUtterance(string:text); utterance.voice = AVSpeechSynthesisVoice(language:"zh-CN")
            playback.begin(utterance, playbackID:next); speech.speak(utterance)
        case "close": shutdown()
        default: event("error", ["code":"invalid-command"])
        }
    }
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        guard let result = playback.finish(utterance), speakingID == id else { return }
        emit(result.merging(["id":id ?? ""]) { _, new in new }); id = nil; speakingID = nil
    }
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        guard playback.finish(utterance) != nil else { return }; event("playbackCancelled"); id = nil; speakingID = nil
    }
}

@main struct VoiceHelperMain {
    static func main() {
        signal(SIGPIPE, SIG_IGN)
        let flags = fcntl(STDOUT_FILENO, F_GETFL)
        guard flags >= 0, fcntl(STDOUT_FILENO, F_SETFL, flags | O_NONBLOCK) == 0 else { exit(2) }
        let app = NSApplication.shared; app.setActivationPolicy(.prohibited)
        let helper = VoiceHelper()
        helper.emit(["type":"ready","version":1])
        DispatchQueue.global(qos:.userInitiated).async {
            var pending = Data()
            while true {
                let data = FileHandle.standardInput.availableData
                if data.isEmpty { let code: Int32 = pending.isEmpty ? 0 : 2; DispatchQueue.main.async { helper.shutdown(code) }; return }
                for byte in data {
                    if byte == 10 {
                        guard !pending.isEmpty, let value = try? JSONSerialization.jsonObject(with:pending) as? [String:Any] else {
                            DispatchQueue.main.async { helper.shutdown(2) }; return
                        }
                        pending.removeAll(keepingCapacity:true)
                        // Wait until the main-thread command completes: bounded admission.
                        DispatchQueue.main.sync { helper.handle(value) }
                    } else {
                        guard pending.count < 65535 else { DispatchQueue.main.async { helper.shutdown(2) }; return }
                        pending.append(byte)
                    }
                }
            }
        }
        app.run()
    }
}
