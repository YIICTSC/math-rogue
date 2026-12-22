import { Capacitor, registerPlugin } from '@capacitor/core';

interface NativeMicrophonePlugin {
  recognize(options: { id: string; lang: string }): Promise<{ alternatives: string[] }>;
  cancelRecognition(options: { id: string }): Promise<void>;
  prepareRecording(options: { id: string }): Promise<void>;
  releaseRecording(options: { id: string }): Promise<void>;
}

export const nativeMicrophone = registerPlugin<NativeMicrophonePlugin>('LearningRogueMicrophone');
export const hasNativeMicrophone = () => Capacitor.isPluginAvailable('LearningRogueMicrophone');

const sessionPrefix = Date.now().toString(36);
let nextSession = 0;
export function microphoneSessionId() {
  return `mic-${sessionPrefix}-${++nextSession}`;
}

// The iOS app normally uses a playback-only session to respect its game audio settings.
export async function prepareStudioMicrophone(): Promise<() => void> {
  if (Capacitor.getPlatform() !== 'ios' || !hasNativeMicrophone()) return () => {};
  const id = microphoneSessionId();
  await nativeMicrophone.prepareRecording({ id });
  return () => { void nativeMicrophone.releaseRecording({ id }).catch(() => undefined); };
}
