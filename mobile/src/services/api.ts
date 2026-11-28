import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeModules, Platform } from "react-native";
import { getExpoGoProjectConfig, isRunningInExpoGo } from "expo";
import { Track, Playlist, HomeFeed } from "../types";

const SERVER_URL_STORAGE_KEY = "@music_app_server_url";
// Android emülatör için 10.0.2.2:8001, yerel PC için localhost:8001
export const DEFAULT_SERVER_URL = "http://10.0.2.2:8001";

let cachedServerUrl: string | null = null;

function extractHost(value: string | null | undefined, requireHttp: boolean): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (requireHttp && !/^https?:\/\//i.test(trimmed)) return null;

  const withoutProtocol = trimmed.replace(/^[a-zA-Z]+:\/\//, "");
  const hostPort = withoutProtocol.split("/")[0];
  const host = hostPort.startsWith("[") ? hostPort : hostPort.split(":")[0];

  if (!host || host === "localhost" || host === "127.0.0.1" || host === "index.android.bundle") {
    return null;
  }
  return host;
}

export function getDetectedExpoBackendUrl(): string | null {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location?.hostname) {
      const host = window.location.hostname;
      if (host && host !== "localhost" && host !== "127.0.0.1") {
        return `http://${host}:8001`;
      }
      return "http://localhost:8001";
    }
    return null;
  }

  try {
    const config = getExpoGoProjectConfig();
    const debuggerHost = extractHost(config?.debuggerHost, false);
    if (debuggerHost) {
      return `http://${debuggerHost}:8001`;
    }
  } catch {}

  if (__DEV__ || isRunningInExpoGo()) {
    try {
      const scriptUrl: string | undefined =
        NativeModules?.SourceCode?.getConstants?.()?.scriptURL ??
        NativeModules?.SourceCode?.scriptURL;
      const bundleHost = extractHost(scriptUrl, true);
      if (bundleHost) {
        return `http://${bundleHost}:8001`;
      }
    } catch {}
  }

  return null;
}

function isPrivateLanUrl(url: string): boolean {
  const host = extractHost(url, true);
  if (!host) return false;
  return (
    host === "10.0.2.2" ||
    host.startsWith("192.168.") ||
    host.startsWith("10.") ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host)
  );
}

async function isBackendReachable(baseUrl: string, timeoutMs: number = 1200): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${baseUrl}/api/v1/health`, { method: "GET" }, timeoutMs);
    return res.ok;
  } catch {
    return false;
  }
}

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
  const detected = getDetectedExpoBackendUrl();

  if (!stored) {
    if (Platform.OS === "web") {
      const webHost =
        typeof window !== "undefined" && window.location?.hostname
          ? window.location.hostname
          : "localhost";
      cachedServerUrl = `http://${webHost}:8001`;
      return cachedServerUrl;
    }
    cachedServerUrl = detected || DEFAULT_SERVER_URL;
    return cachedServerUrl;
  }

  // Expo Go'da bilgisayarın yerel ağ IP'si değişmişse otomatik algılanan yeni IP'ye geç
  if (
    isRunningInExpoGo() &&
    detected &&
    stored !== detected &&
    isPrivateLanUrl(stored)
  ) {
    const detectedAlive = await isBackendReachable(detected, 1200);
    if (detectedAlive) {
      await AsyncStorage.setItem(SERVER_URL_STORAGE_KEY, detected);
      cachedServerUrl = detected;
      return cachedServerUrl;
    }
  }

  cachedServerUrl = stored;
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

export async function fetchHomeFeed(mood?: string | null): Promise<HomeFeed> {
  const base = await getServerUrl();
  const qs = mood ? `?mood=${encodeURIComponent(mood)}` : "";
  const res = await fetchWithTimeout(`${base}/api/v1/home${qs}`, undefined, 5000);
  if (!res.ok) throw new Error("Ana sayfa verileri alınamadı");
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
