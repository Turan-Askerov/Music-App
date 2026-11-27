import AsyncStorage from "@react-native-async-storage/async-storage";
import { Track, Playlist } from "../types";

const SERVER_URL_STORAGE_KEY = "@music_app_server_url";
// Android emülatör için 10.0.2.2:8001, yerel PC için localhost:8001
export const DEFAULT_SERVER_URL = "http://10.0.2.2:8001";

let cachedServerUrl: string | null = null;

async function fetchWithTimeout(
  url: string,
  options?: RequestInit,
  timeoutMs: number = 4000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function getServerUrl(): Promise<string> {
  if (cachedServerUrl) return cachedServerUrl;
  const stored = await AsyncStorage.getItem(SERVER_URL_STORAGE_KEY);
  cachedServerUrl = stored || DEFAULT_SERVER_URL;
  return cachedServerUrl;
}

export async function setServerUrl(url: string): Promise<void> {
  let cleanUrl = url.trim();
  if (cleanUrl.endsWith("/")) {
    cleanUrl = cleanUrl.slice(0, -1);
  }
  await AsyncStorage.setItem(SERVER_URL_STORAGE_KEY, cleanUrl);
  cachedServerUrl = cleanUrl;
}

export async function checkServerHealth(): Promise<{ ok: boolean; message: string; activeDb?: string }> {
  try {
    const base = await getServerUrl();
    const res = await fetchWithTimeout(`${base}/api/v1/health`, { method: "GET" }, 4000);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { ok: true, message: "Bağlantı Başarılı", activeDb: data.active_database };
  } catch (err: any) {
    const msg = err?.name === "AbortError" ? "Zaman aşımı (sunucuya ulaşılamadı)" : err.message;
    return { ok: false, message: `Bağlantı Hatası: ${msg}` };
  }
}

export async function fetchTracks(params?: { q?: string; mood?: string; liked?: boolean }): Promise<Track[]> {
  const base = await getServerUrl();
  const query = new URLSearchParams();
  if (params?.q) query.append("q", params.q);
  if (params?.mood) query.append("mood", params.mood);
  if (params?.liked !== undefined) query.append("liked", String(params.liked));

  const url = `${base}/api/v1/tracks?${query.toString()}`;
  const res = await fetchWithTimeout(url, undefined, 4000);
  if (!res.ok) throw new Error("Parçalar yüklenemedi");
  const data = await res.json();
  return data.items;
}

export async function toggleLikeTrack(trackId: number): Promise<Track> {
  const base = await getServerUrl();
  const res = await fetchWithTimeout(`${base}/api/v1/tracks/${trackId}/like`, { method: "POST" }, 4000);
  if (!res.ok) throw new Error("Beğenme işlemi başarısız");
  return await res.json();
}

export async function recordTrackPlay(trackId: number, duration: number = 0): Promise<void> {
  const base = await getServerUrl();
  await fetchWithTimeout(`${base}/api/v1/tracks/${trackId}/play?duration_played=${duration}`, { method: "POST" }, 3000);
}

export async function fetchPlaylists(): Promise<Playlist[]> {
  const base = await getServerUrl();
  const res = await fetchWithTimeout(`${base}/api/v1/playlists`, undefined, 4000);
  if (!res.ok) throw new Error("Çalma listeleri alınamadı");
  return await res.json();
}

export function getFullMediaUrl(base: string, pathOrUrl: string | null): string | null {
  if (!pathOrUrl) return null;
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  const cleanPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${cleanPath}`;
}
