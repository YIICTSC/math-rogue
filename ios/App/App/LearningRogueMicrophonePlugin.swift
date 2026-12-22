import AVFoundation
import Capacitor
import Speech
import UIKit

class LearningRogueBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LearningRogueMicrophonePlugin())
    }
}

// All session changes run on the main thread, including the app delegate's callbacks.
enum GameMicrophoneSession {
    private static var owner: String?
    private static let session = AVAudioSession.sharedInstance()

    static func prepare(_ id: String) throws {
        try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetooth])
        do {
            try session.setActive(true)
            owner = id
        } catch {
            configurePlayback()
            throw error
        }
    }

    static var isInUse: Bool { owner != nil }

    static func release(_ id: String) {
        guard owner == id else { return }
        owner = nil
        configurePlayback()
    }

    static func configurePlayback() {
        guard owner == nil, UIApplication.shared.applicationState != .background else { return }
        do {
            // Keep explicitly enabled game audio audible with the silent switch on.
            try session.setCategory(.playback, mode: .default)
            try session.setActive(true)
        } catch {
            print("Failed to configure game audio session: \(error)")
        }
    }

    static func enterBackground() {
        owner = nil
        do {
            try session.setActive(false, options: .notifyOthersOnDeactivation)
        } catch {
            print("Failed to deactivate game audio session: \(error)")
        }
    }
}

@objc(LearningRogueMicrophonePlugin)
public class LearningRogueMicrophonePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LearningRogueMicrophonePlugin"
    public let jsName = "LearningRogueMicrophone"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recognize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelRecognition", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prepareRecording", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "releaseRecording", returnType: CAPPluginReturnPromise)
    ]

    private var pending: CAPPluginCall?
    private var recognitionID: String?
    private var recognizer: SFSpeechRecognizer?
    private var engine: AVAudioEngine?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var timer: Timer?

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(stopIfInterrupted),
                                               name: UIApplication.didEnterBackgroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(stopIfInterrupted),
                                               name: AVAudioSession.interruptionNotification, object: nil)
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func stopIfInterrupted(_ notification: Notification) {
        if notification.name == AVAudioSession.interruptionNotification {
            let type = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            guard type == AVAudioSession.InterruptionType.began.rawValue else { return }
        }
        DispatchQueue.main.async { self.finish(code: "aborted") }
    }

    @objc func prepareRecording(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = call.getString("id"), self.pending == nil, !GameMicrophoneSession.isInUse else {
                call.reject("The microphone is already in use.", "busy")
                return
            }
            guard UIApplication.shared.applicationState != .background else {
                call.reject("The app is in the background.", "aborted")
                return
            }
            self.authorizeMicrophone { granted in
                guard granted else {
                    call.reject("Microphone access is disabled.", "not-allowed")
                    return
                }
                // A different request may have started while the permission dialog was open.
                guard self.pending == nil, !GameMicrophoneSession.isInUse,
                      UIApplication.shared.applicationState != .background else {
                    call.reject("Microphone access was interrupted.", "aborted")
                    return
                }
                do {
                    try GameMicrophoneSession.prepare(id)
                    call.resolve()
                } catch {
                    call.reject("Microphone setup failed.", "recognition-failed")
                }
            }
        }
    }

    @objc func releaseRecording(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let id = call.getString("id") { GameMicrophoneSession.release(id) }
            call.resolve()
        }
    }

    @objc func recognize(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = call.getString("id"), self.pending == nil, !GameMicrophoneSession.isInUse else {
                call.reject("The microphone is already in use.", "busy")
                return
            }
            self.pending = call
            self.recognitionID = id
            let lang = call.getString("lang") ?? "en-US"
            SFSpeechRecognizer.requestAuthorization { status in
                DispatchQueue.main.async {
                    guard self.pending === call else { return }
                    guard status == .authorized else { self.finish(code: "speech-not-allowed"); return }
                    self.authorizeMicrophone { granted in
                        guard self.pending === call else { return }
                        guard granted else { self.finish(code: "not-allowed"); return }
                        self.start(lang)
                    }
                }
            }
        }
    }

    private func authorizeMicrophone(_ completion: @escaping (Bool) -> Void) {
        let session = AVAudioSession.sharedInstance()
        switch session.recordPermission {
        case .granted: completion(true)
        case .denied: completion(false)
        default:
            session.requestRecordPermission { granted in
                DispatchQueue.main.async { completion(granted) }
            }
        }
    }

    private func start(_ lang: String) {
        guard UIApplication.shared.applicationState != .background, let id = recognitionID else {
            finish(code: "aborted")
            return
        }
        guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: lang)), recognizer.isAvailable else {
            finish(code: "unavailable")
            return
        }
        self.recognizer = recognizer
        do {
            try GameMicrophoneSession.prepare(id)
            let engine = AVAudioEngine()
            let input = engine.inputNode
            let format = input.outputFormat(forBus: 0)
            guard format.sampleRate > 0, format.channelCount > 0 else {
                finish(code: "unavailable")
                return
            }
            let request = SFSpeechAudioBufferRecognitionRequest()
            request.shouldReportPartialResults = true
            request.taskHint = .dictation
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
                request.append(buffer)
            }
            self.request = request
            self.engine = engine
            engine.prepare()
            try engine.start()
            task = recognizer.recognitionTask(with: request) { result, error in
                DispatchQueue.main.async {
                    guard self.recognitionID == id else { return }
                    if let result = result, result.isFinal {
                        let choices = result.transcriptions.prefix(5).map(\.formattedString)
                        if choices.isEmpty { self.finish(code: "no-speech") }
                        else { self.finish(alternatives: choices) }
                    } else if let error = error as NSError? {
                        // Speech returns this code when there was no recognized utterance.
                        self.finish(code: error.domain == "kAFAssistantErrorDomain" && error.code == 1110
                                    ? "no-speech" : "recognition-failed")
                    }
                }
            }
            timer = Timer.scheduledTimer(withTimeInterval: 10, repeats: false) { [weak self] _ in
                guard let self = self else { return }
                self.stopInput()
                self.timer = Timer.scheduledTimer(withTimeInterval: 3, repeats: false) { [weak self] _ in
                    self?.finish(code: "no-speech")
                }
            }
        } catch {
            finish(code: "recognition-failed")
        }
    }

    @objc func cancelRecognition(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let id = call.getString("id"), id == self.recognitionID {
                self.finish(code: "aborted")
            }
            call.resolve()
        }
    }

    private func stopInput() {
        guard let engine = engine else { return }
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        self.engine = nil
    }

    private func finish(alternatives: [String]? = nil, code: String = "no-speech") {
        guard let call = pending, let id = recognitionID else { return }
        pending = nil
        recognitionID = nil
        timer?.invalidate()
        timer = nil
        stopInput()
        task?.cancel()
        task = nil
        request = nil
        recognizer = nil
        GameMicrophoneSession.release(id)
        if let alternatives = alternatives { call.resolve(["alternatives": alternatives]) }
        else { call.reject("Speech recognition stopped.", code) }
    }
}
