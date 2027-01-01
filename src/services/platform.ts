/** Teilen und Datei-Export. Auf Android über Filesystem + System-Teilen-Dialog. */
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export async function copy(text: string) {
  await navigator.clipboard.writeText(text);
}

/** true = Teilen-Dialog, false = in die Zwischenablage kopiert */
export async function shareText(title: string, text: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) { await Share.share({ title, text }); return true; }
  if (navigator.share) { await navigator.share({ title, text }); return true; }
  await copy(text);
  return false;
}

export async function exportFile(name: string, content: string, mime: string) {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [uri] });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
