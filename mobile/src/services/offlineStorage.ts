import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { Track } from "../types";
import { getFullMediaUrl } from "./api";

const OFFLINE_INDEX_KEY = "@music_app_offline_tracks_v1";
const OFFLINE_DIR_NAME = "offline_music";

let indexMutex: Promise<unknown> = Promise.resolve();

function withIndexLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = indexMutex.then(fn, fn);
  indexMutex = next.catch(() => {});
  return next;
}

export interface DownloadedTrackRecord {
  track: Track;
  localAudioUri: string;
  localCoverUri: string | null;
  downloadedBytes: number;
  downloadedAt: string;
}

function getExtensionFromTrack(track: Track): string {
  const mime = (track.mime_type || "").toLowerCase();
  if (mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac")) return ".m4a";
  if (mime.includes("flac")) return ".flac";
  if (mime.includes("wav")) return ".wav";
  if (mime.includes("ogg")) return ".ogg";
  return ".mp3";
}

function getOfflineDirectory(): Directory | null {
  if (Platform.OS === "web") return null;
  const dir = new Directory(Paths.document, OFFLINE_DIR_NAME);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function safeDeleteFile(file: File | null | undefined): void {
  if (!file) return;
  try {
    if (file.exists) {
      file.delete();
    }
  } catch {}
}

function verifyLocalUriExists(uri: string | null | undefined): boolean {
  if (!uri || Platform.OS === "web") return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export async function loadDownloadedTracksMap(): Promise<Record<number, DownloadedTrackRecord>> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_INDEX_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, DownloadedTrackRecord>;
    const verified: Record<number, DownloadedTrackRecord> = {};
    let changed = false;

    for (const [idKey, record] of Object.entries(parsed)) {
      if (!record?.track || !verifyLocalUriExists(record.localAudioUri)) {
        changed = true;
        continue;
      }
      const coverOk = verifyLocalUriExists(record.localCoverUri);
      if (record.localCoverUri && !coverOk) {
        changed = true;
      }
      verified[Number(idKey)] = {
        ...record,
        localCoverUri: coverOk ? record.localCoverUri : null,
      };
    }

    if (changed) {
      await AsyncStorage.setItem(OFFLINE_INDEX_KEY, JSON.stringify(verified));
    }
    return verified;
  } catch (e) {
    console.log("Offline liste okuma hatası:", e);
    return {};
  }
}

async function saveDownloadedTracksMap(map: Record<number, DownloadedTrackRecord>): Promise<void> {
  await AsyncStorage.setItem(OFFLINE_INDEX_KEY, JSON.stringify(map));
}

export function resolveHybridAudioUri(
  track: Track,
  serverUrl: string,
  downloadedMap: Record<number, DownloadedTrackRecord>
): string | null {
  const localRecord = downloadedMap[track.id];
  if (localRecord && verifyLocalUriExists(localRecord.localAudioUri)) {
    return localRecord.localAudioUri;
  }
  return getFullMediaUrl(serverUrl, track.stream_url);
}

export function resolveHybridCoverUri(
  track: Track,
  serverUrl: string,
  downloadedMap: Record<number, DownloadedTrackRecord>
): string | null {
  const localRecord = downloadedMap[track.id];
  if (localRecord?.localCoverUri && verifyLocalUriExists(localRecord.localCoverUri)) {
    return localRecord.localCoverUri;
  }
  const coverPath = track.cover_url || `/api/v1/media/${track.id}/cover`;
  return getFullMediaUrl(serverUrl, coverPath);
}

export async function downloadTrackToDevice(
  track: Track,
  serverUrl: string,
  onProgress?: (ratio: number) => void
): Promise<DownloadedTrackRecord> {
  if (Platform.OS === "web") {
    throw new Error("Çevrimdışı indirme yalnızca Android/iOS cihazlarda desteklenir.");
  }

  const offlineDir = getOfflineDirectory();
  if (!offlineDir) {
    throw new Error("Çevrimdışı klasör oluşturulamadı.");
  }

  const audioUrl = getFullMediaUrl(serverUrl, track.stream_url);
  if (!audioUrl) {
    throw new Error("Parça indirme adresi geçersiz.");
  }

  const ext = getExtensionFromTrack(track);
  const destAudioFile = new File(offlineDir, `track_${track.id}${ext}`);
  const destCoverFile = new File(offlineDir, `cover_${track.id}.png`);

  try {
    const downloadedAudio = await File.downloadFileAsync(audioUrl, destAudioFile, {
      idempotent: true,
      onProgress: ({ bytesWritten, totalBytes }) => {
        if (!onProgress) return;
        if (totalBytes > 0) {
          onProgress(Math.min(0.95, bytesWritten / totalBytes));
        } else if (track.file_size_bytes > 0) {
          onProgress(Math.min(0.95, bytesWritten / track.file_size_bytes));
        }
      },
    });

    let localCoverUri: string | null = null;
    const coverPath = track.cover_url || `/api/v1/media/${track.id}/cover`;
    const coverUrl = getFullMediaUrl(serverUrl, coverPath);
    if (coverUrl) {
      try {
        const downloadedCover = await File.downloadFileAsync(coverUrl, destCoverFile, {
          idempotent: true,
        });
        localCoverUri = downloadedCover.uri;
      } catch {
        safeDeleteFile(destCoverFile);
        localCoverUri = null;
      }
    }

    onProgress?.(1);

    const record: DownloadedTrackRecord = {
      track,
      localAudioUri: downloadedAudio.uri,
      localCoverUri,
      downloadedBytes: downloadedAudio.size || track.file_size_bytes || 0,
      downloadedAt: new Date().toISOString(),
    };

    await withIndexLock(async () => {
      const currentMap = await loadDownloadedTracksMap();
      currentMap[track.id] = record;
      await saveDownloadedTracksMap(currentMap);
    });

    return record;
  } catch (err) {
    safeDeleteFile(destAudioFile);
    safeDeleteFile(destCoverFile);
    throw err;
  }
}

export async function removeDownloadedTrack(
  trackId: number
): Promise<Record<number, DownloadedTrackRecord>> {
  return withIndexLock(async () => {
    const currentMap = await loadDownloadedTracksMap();
    const record = currentMap[trackId];

    if (record && Platform.OS !== "web") {
      safeDeleteFile(new File(record.localAudioUri));
      if (record.localCoverUri) {
        safeDeleteFile(new File(record.localCoverUri));
      }
    }

    delete currentMap[trackId];
    await saveDownloadedTracksMap(currentMap);
    return currentMap;
  });
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.max(1, Math.round(kb))} KB`;
}
