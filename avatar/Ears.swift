// The microphone without what this Mac plays, for voice.py: 16000 samples a second, as 32-bit floats, on its output.
// It ends with its input, and when another microphone or speaker is chosen.
import AVFoundation
import CoreAudio

let engine = AVAudioEngine(), ear = engine.inputNode
try ear.setVoiceProcessingEnabled(true)
if #available(macOS 14, *) { ear.voiceProcessingOtherAudioDuckingConfiguration = .init(enableAdvancedDucking: false, duckingLevel: .min) }
// Without an output of its own nothing is taken out.
engine.connect(engine.mainMixerNode, to: engine.outputNode, format: AVAudioFormat(standardFormatWithSampleRate: 48000, channels: 1))

let heard = ear.outputFormat(forBus: 0)
guard let one = AVAudioFormat(standardFormatWithSampleRate: heard.sampleRate, channels: 1), let told = AVAudioFormat(standardFormatWithSampleRate: 16000, channels: 1),
      let converter = AVAudioConverter(from: one, to: told) else { exit(1) }
let writer = DispatchQueue(label: "writer") // voice.py may be held up by its model for a second
ear.installTap(onBus: 0, bufferSize: 1024, format: heard) { all, _ in
    guard let mono = AVAudioPCMBuffer(pcmFormat: one, frameCapacity: all.frameLength), let out = AVAudioPCMBuffer(pcmFormat: told, frameCapacity: all.frameLength) else { return }
    mono.frameLength = all.frameLength
    mono.floatChannelData![0].update(from: all.floatChannelData![0], count: Int(all.frameLength)) // the others are as the microphones hear it
    var given = false
    converter.convert(to: out, error: nil) { _, status in
        status.pointee = given ? .noDataNow : .haveData
        defer { given = true }
        return given ? nil : mono
    }
    let data = Data(bytes: out.floatChannelData![0], count: Int(out.frameLength) * 4)
    writer.async { FileHandle.standardOutput.write(data) }
}

for what in [kAudioHardwarePropertyDefaultInputDevice, kAudioHardwarePropertyDefaultOutputDevice] {
    var at = AudioObjectPropertyAddress(mSelector: what, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
    AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &at, .main) { _, _ in exit(0) }
}
Thread.detachNewThread {
    while !FileHandle.standardInput.availableData.isEmpty {}
    exit(0)
}
engine.prepare()
try engine.start()
dispatchMain()
