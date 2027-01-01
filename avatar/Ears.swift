// The microphone for voice.py, and beside each sample what this Mac plays then, for voice.py to take it out:
// 16000 pairs a second, as 32-bit floats, on its output. macOS could take it out itself, but turns all other sound down meanwhile.
// It ends with its input, and when another microphone or speaker is chosen.
import AVFoundation
import CoreAudio

let writer = DispatchQueue(label: "writer") // voice.py may be held up by its model for a second

func whenDevicesChange(_ run: @escaping () -> Void) {
    for what in [kAudioHardwarePropertyDefaultInputDevice, kAudioHardwarePropertyDefaultOutputDevice] {
        var at = AudioObjectPropertyAddress(mSelector: what, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &at, .main) { _, _ in run() }
    }
}

func whenInputEnds(_ run: @escaping () -> Void) {
    Thread.detachNewThread {
        while !FileHandle.standardInput.availableData.isEmpty {}
        run()
    }
}

func once(_ buffer: AVAudioPCMBuffer) -> AVAudioConverterInputBlock {
    var given = false
    return { _, status in
        status.pointee = given ? .noDataNow : .haveData
        defer { given = true }
        return given ? nil : buffer
    }
}

func read<T>(_ object: AudioObjectID, _ selector: AudioObjectPropertySelector, _ value: inout T) -> Bool {
    var at = AudioObjectPropertyAddress(mSelector: selector, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain), size = UInt32(MemoryLayout<T>.size)
    return AudioObjectGetPropertyData(object, &at, 0, nil, &size, &value) == noErr
}

// The microphone and a tap of all that is played, as one device: so the two keep the same time.
@available(macOS 14.2, *)
func withPlayed() {
    var microphone = AudioObjectID(0), name = "" as CFString
    guard read(AudioObjectID(kAudioObjectSystemObject), kAudioHardwarePropertyDefaultInputDevice, &microphone), read(microphone, kAudioDevicePropertyDeviceUID, &name) else { exit(1) }
    let played = CATapDescription(stereoGlobalTapButExcludeProcesses: [])
    played.uuid = UUID()
    played.muteBehavior = .unmuted
    played.isPrivate = true
    var tap = AudioObjectID(kAudioObjectUnknown)
    guard AudioHardwareCreateProcessTap(played, &tap) == noErr else { exit(1) }
    let both: [String: Any] = [
        kAudioAggregateDeviceNameKey: "ears", kAudioAggregateDeviceUIDKey: UUID().uuidString, kAudioAggregateDeviceMainSubDeviceKey: name, kAudioAggregateDeviceIsPrivateKey: true, kAudioAggregateDeviceTapAutoStartKey: true,
        kAudioAggregateDeviceSubDeviceListKey: [[kAudioSubDeviceUIDKey: name]], kAudioAggregateDeviceTapListKey: [[kAudioSubTapUIDKey: played.uuid.uuidString, kAudioSubTapDriftCompensationKey: true]],
    ]
    var device = AudioObjectID(0), rate = Float64(0)
    guard AudioHardwareCreateAggregateDevice(both as CFDictionary, &device) == noErr else { exit(1) }
    var proc: AudioDeviceIOProcID?
    let end: () -> Void = {
        AudioDeviceStop(device, proc)
        AudioHardwareDestroyAggregateDevice(device)
        AudioHardwareDestroyProcessTap(tap)
        exit(0)
    }
    guard read(device, kAudioDevicePropertyNominalSampleRate, &rate), rate > 0, let heard = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 2),
          let told = AVAudioFormat(standardFormatWithSampleRate: 16000, channels: 2), let converter = AVAudioConverter(from: heard, to: told) else { end(); return }
    // Each stream has a buffer of its own: the microphone comes first, the tap last.
    let status = AudioDeviceCreateIOProcIDWithBlock(&proc, device, DispatchQueue(label: "ears")) { _, input, _, _, _ in
        let list = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: input))
        guard list.count >= 2, let mine = list[0].mData, let theirs = list[list.count - 1].mData else { return }
        let wide = Int(list[0].mNumberChannels), tapped = Int(list[list.count - 1].mNumberChannels), frames = Int(list[0].mDataByteSize) / 4 / max(1, wide)
        guard frames > 0, Int(list[list.count - 1].mDataByteSize) / 4 / max(1, tapped) == frames, let pair = AVAudioPCMBuffer(pcmFormat: heard, frameCapacity: AVAudioFrameCount(frames)),
              let out = AVAudioPCMBuffer(pcmFormat: told, frameCapacity: AVAudioFrameCount(frames)) else { return }
        pair.frameLength = AVAudioFrameCount(frames)
        let a = mine.assumingMemoryBound(to: Float32.self), b = theirs.assumingMemoryBound(to: Float32.self), left = pair.floatChannelData![0], right = pair.floatChannelData![1]
        for i in 0..<frames {
            left[i] = a[i * wide]
            var sum: Float32 = 0
            for c in 0..<tapped { sum += b[i * tapped + c] }
            right[i] = sum / Float32(tapped)
        }
        converter.convert(to: out, error: nil, withInputFrom: once(pair))
        var mixed = [Float32](repeating: 0, count: Int(out.frameLength) * 2)
        for i in 0..<Int(out.frameLength) { mixed[2 * i] = out.floatChannelData![0][i]; mixed[2 * i + 1] = out.floatChannelData![1][i] }
        let data = mixed.withUnsafeBufferPointer { Data(buffer: $0) }
        writer.async { FileHandle.standardOutput.write(data) }
    }
    guard status == noErr, AudioDeviceStart(device, proc) == noErr else { end(); return }
    whenDevicesChange(end)
    whenInputEnds(end)
}

if #available(macOS 14.2, *) { withPlayed() } else { exit(1) }
dispatchMain()
