import { toWav } from './audio';
import recordingWorkletUrl from './recording-worklet.js?url&no-inline';

export interface MicrophoneRecording {
  input: MediaStreamAudioSourceNode;
  finish(): { audio: Blob; duration: number } | undefined;
  dispose(): void;
}

export async function captureMicrophone(
  context: AudioContext,
  stream: MediaStream,
  maxSeconds: number,
  onError: () => void,
): Promise<MicrophoneRecording> {
  const sampleRate = context.sampleRate;
  const samples = new Float32Array(Math.floor(maxSeconds * sampleRate));
  let length = 0;
  const append = (data: Float32Array) => {
    const count = Math.min(data.length, samples.length - length);
    samples.set(data.subarray(0, count), length);
    length += count;
  };

  let worklet: AudioWorkletNode | undefined;
  if (context.audioWorklet) {
    try {
      await context.audioWorklet.addModule(recordingWorkletUrl);
      worklet = new AudioWorkletNode(context, 'studio-microphone-recorder', { channelCount: 1, channelCountMode: 'explicit' });
    } catch {
      // Some embedded browsers cannot load worklet modules.
    }
  }

  const input = context.createMediaStreamSource(stream);
  const silence = context.createGain();
  silence.gain.value = 0;
  let node: AudioNode;
  let detach: () => void;
  if (worklet) {
    const recorder = worklet;
    recorder.port.onmessage = event => append(event.data);
    recorder.onprocessorerror = onError;
    node = recorder;
    detach = () => {
      recorder.onprocessorerror = null;
      recorder.port.onmessage = null;
      recorder.port.close();
    };
  } else {
    const recorder = context.createScriptProcessor(1024, 1, 1);
    recorder.onaudioprocess = event => append(event.inputBuffer.getChannelData(0));
    node = recorder;
    detach = () => { recorder.onaudioprocess = null; };
  }
  input.connect(node).connect(silence).connect(context.destination);

  return {
    input,
    finish() {
      const duration = length / sampleRate;
      if (duration < 0.1) return undefined;
      const buffer = context.createBuffer(1, length, sampleRate);
      buffer.getChannelData(0).set(samples.subarray(0, length));
      return { audio: toWav(buffer), duration };
    },
    dispose() {
      detach();
      input.disconnect();
      node.disconnect();
      silence.disconnect();
    },
  };
}
