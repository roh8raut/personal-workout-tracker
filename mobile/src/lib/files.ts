// Backup file helpers. Uses a browser download on web and the native share sheet on iOS/Android.
import { Platform } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { File as ExpoFile, Paths } from "expo-file-system";

export type ExportOutcome = "downloaded" | "shared";

function decodeBase64Utf8(base64: string): string {
  const raw = base64.includes(",") && base64.trimStart().startsWith("data:")
    ? base64.slice(base64.indexOf(",") + 1)
    : base64;
  const binary = atob(raw);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function saveBackupFile(text: string, filename: string): Promise<ExportOutcome> {
  if (Platform.OS === "web") {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return "downloaded";
  }

  const file = new ExpoFile(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  await file.write(text);

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error("Sharing is not available on this device.");
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    dialogTitle: "Export Repbook backup",
    UTI: "public.json",
  });
  return "shared";
}

// Returns the picked file's text, or null when the user cancelled.
export async function pickBackupText(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: Platform.OS === "web" ? ["application/json", "text/plain", ".json"] : "*/*",
    copyToCacheDirectory: true,
    multiple: false,
    base64: Platform.OS === "web",
  });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];

  if (Platform.OS === "web") {
    if (asset.file) return await asset.file.text();
    if (asset.base64) return decodeBase64Utf8(asset.base64);
    if (asset.uri) {
      const res = await fetch(asset.uri);
      return await res.text();
    }
    throw new Error("Could not read the selected file.");
  }

  const file = new ExpoFile(asset.uri);
  return await file.text();
}
