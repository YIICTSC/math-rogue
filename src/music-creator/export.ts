import {Capacitor} from '@capacitor/core';

const base64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).slice(String(reader.result).indexOf(',') + 1));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

export async function exportWavFile(wav: Blob, rawName: string): Promise<'documents' | 'download'> {
  const name = (rawName.trim() || 'Learning Rogue').replace(/[\\/:*?"<>|]/g, '_').replace(/^\.+/, '_');
  if (Capacitor.isNativePlatform()) {
    const {Filesystem, Directory} = await import('@capacitor/filesystem');
    const folder = 'Learning Rogue Music';
    const suffix = new Date().toISOString().replace(/[:.]/g, '-');
    const path = folder + '/' + name + '-' + suffix + '.wav';
    try {
      // Large recordings are transferred in bounded pieces rather than one
      // large JavaScript/native bridge message.
      const chunk = 512 * 1024;
      await Filesystem.writeFile({path, directory: Directory.Documents, recursive: true, data: await base64(wav.slice(0, chunk))});
      for (let start = chunk; start < wav.size; start += chunk) {
        await Filesystem.appendFile({path, directory: Directory.Documents, data: await base64(wav.slice(start, start + chunk))});
      }
      return 'documents';
    } catch (error) {
      await Filesystem.deleteFile({path,directory: Directory.Documents}).catch(() => {});
      throw error;
    }
  }
  const url = URL.createObjectURL(wav);
  const link = document.createElement('a');
  link.href = url; link.download = name + '.wav';
  document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'download';
}
