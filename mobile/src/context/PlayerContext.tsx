import React, { createContext, useContext, useEffect, useMemo, useState, useRef } from "react";
import { Alert, Platform } from "react-native";
import { isRunningInExpoGo } from "expo";
import {
  AudioLockScreenOptions,
  AudioMetadata,
  AudioPlaylist,
  AudioPlaylistLoopMode,
  AudioPlaylistStatus,
  createAudioPlaylist,
  requestNotificationPermissionsAsync,
  setAudioModeAsync,
} from "expo-audio";
import { Track } from "../types";
import { getServerUrl, recordTrackPlay, toggleLikeTrack } from "../services/api";
import {
  DownloadedTrackRecord,
  downloadTrackToDevice,
  loadDownloadedTracksMap,
  removeDownloadedTrack,
  resolveHybridAudioUri,
  resolveHybridCoverUri,
} from "../services/offlineStorage";

interface PlayerContextType {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  isShuffle: boolean;
  isRepeat: boolean;
  mode: "audio" | "video";
  isFullPlayerOpen: boolean;
  serverUrl: string;
  downloadedMap: Record<number, DownloadedTrackRecord>;
  downloadedTracks: Track[];
  totalDownloadedBytes: number;
  downloadProgress: Record<number, number>;
  isTrackDownloaded: (trackId: number) => boolean;
  getCoverUri: (track: Track) => string | null;
  downloadTrack: (track: Track) => Promise<void>;
  downloadTracksBatch: (tracks: Track[]) => Promise<void>;
  deleteDownloadedTrack: (trackId: number) => Promise<void>;
  playTrack: (track: Track, newQueue?: Track[]) => Promise<void>;
  togglePlay: () => void;
  seekTo: (seconds: number) => Promise<void>;
  skipNext: () => void;
  skipPrevious: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  setMode: (mode: "audio" | "video") => void;
  openFullPlayer: () => void;
  closeFullPlayer: () => void;
  toggleLike: (track: Track) => Promise<void>;
  refreshServerUrl: () => Promise<void>;
}

const LOCK_SCREEN_OPTIONS: AudioLockScreenOptions = {
  showNextTrack: true,
  showPreviousTrack: true,
  showSeekForward: false,
  showSeekBackward: false,
};

function buildLockScreenMetadata(
  track: Track,
  baseUrl: string,
  downloadedMap: Record<number, DownloadedTrackRecord>
): AudioMetadata {
  const artworkUri = resolveHybridCoverUri(track, baseUrl, downloadedMap);
  return {
    title: track.title,
    artist: track.artist,
    albumTitle: track.album || undefined,
    artworkUrl: artworkUri || undefined,
  };
}

function shuffleWithLeadTrack(tracks: Track[], leadTrack: Track): Track[] {
  const rest = tracks.filter(t => t.id !== leadTrack.id);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [leadTrack, ...rest];
}

function areSameQueues(a: Track[], b: Track[]): boolean {
  return a.length === b.length && a.every((item, idx) => item.id === b[idx].id);
}

function areSameStringArrays(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, idx) => item === b[idx]);
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [mode, setMode] = useState<"audio" | "video">("audio");
  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);
  const [serverUrl, setServerUrlState] = useState("");
  const [downloadedMap, setDownloadedMap] = useState<Record<number, DownloadedTrackRecord>>({});
  const [downloadProgress, setDownloadProgress] = useState<Record<number, number>>({});

  const playlistRef = useRef<AudioPlaylist | null>(null);
  const statusSubRef = useRef<{ remove: () => void } | null>(null);
  const trackChangedSubRef = useRef<{ remove: () => void } | null>(null);
  const queueRef = useRef<Track[]>([]);
  const currentTrackRef = useRef<Track | null>(null);
  const serverUrlRef = useRef("");
  const activeStreamUrisRef = useRef<string[]>([]);
  const downloadedMapRef = useRef<Record<number, DownloadedTrackRecord>>({});
  const inFlightDownloadsRef = useRef<Set<number>>(new Set());
  const isRepeatRef = useRef(false);
  const isShuffleRef = useRef(false);
  const queueWasShuffledRef = useRef(false);
  const lastRecordedTrackIdRef = useRef<number | null>(null);

  const disposePlaylist = () => {
    statusSubRef.current?.remove();
    statusSubRef.current = null;
    trackChangedSubRef.current?.remove();
    trackChangedSubRef.current = null;

    const existing = playlistRef.current;
    playlistRef.current = null;
    activeStreamUrisRef.current = [];
    if (existing) {
      try {
        existing.clearLockScreenControls();
      } catch {}
      try {
        existing.destroy();
      } catch {}
      try {
        (existing as unknown as { release?: () => void }).release?.();
      } catch {}
    }
  };

  useEffect(() => {
    let mounted = true;
    async function initAudioAndOffline() {
      try {
        const [url, offlineIndex] = await Promise.all([
          getServerUrl(),
          loadDownloadedTracksMap(),
        ]);
        if (mounted) {
          setServerUrlState(url);
          serverUrlRef.current = url;
          setDownloadedMap(offlineIndex);
          downloadedMapRef.current = offlineIndex;
        }
        // Arka planda oynatma ve Android Media3 kilit ekranı oturumu (yalnızca native)
        if (Platform.OS !== "web") {
          await setAudioModeAsync({
            playsInSilentMode: true,
            shouldPlayInBackground: true,
            interruptionMode: "doNotMix",
          });
          if (Platform.OS === "android" && !isRunningInExpoGo()) {
            await requestNotificationPermissionsAsync().catch(() => {});
          }
        }
      } catch (e) {
        console.log("Audio başlatma:", e);
      }
    }
    initAudioAndOffline();
    return () => {
      mounted = false;
      disposePlaylist();
    };
  }, []);

  const downloadedTracks = useMemo(
    () =>
      Object.values(downloadedMap)
        .sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt))
        .map(item => item.track),
    [downloadedMap]
  );

  const totalDownloadedBytes = useMemo(
    () => Object.values(downloadedMap).reduce((sum, item) => sum + (item.downloadedBytes || 0), 0),
    [downloadedMap]
  );

  const isTrackDownloaded = (trackId: number): boolean => Boolean(downloadedMap[trackId]);

  const getCoverUri = (track: Track): string | null =>
    resolveHybridCoverUri(track, serverUrl, downloadedMap);

  const refreshServerUrl = async () => {
    const url = await getServerUrl();
    setServerUrlState(url);
    serverUrlRef.current = url;
  };

  const downloadTrack = async (track: Track) => {
    if (inFlightDownloadsRef.current.has(track.id) || downloadedMapRef.current[track.id]) {
      return;
    }

    inFlightDownloadsRef.current.add(track.id);
    setDownloadProgress(prev => ({ ...prev, [track.id]: 0.02 }));

    try {
      const url = serverUrlRef.current || (await getServerUrl());
      const record = await downloadTrackToDevice(track, url, ratio => {
        setDownloadProgress(prev => ({ ...prev, [track.id]: ratio }));
      });
      setDownloadedMap(prev => {
        const next = { ...prev, [track.id]: record };
        downloadedMapRef.current = next;
        return next;
      });
    } catch (e: any) {
      Alert.alert(
        "İndirme Başarısız",
        e?.message || "Şarkı cihaza indirilemedi. Sunucu bağlantısını kontrol edin."
      );
    } finally {
      inFlightDownloadsRef.current.delete(track.id);
      setDownloadProgress(prev => {
        const next = { ...prev };
        delete next[track.id];
        return next;
      });
    }
  };

  const downloadTracksBatch = async (tracks: Track[]) => {
    const missing = tracks.filter(
      t => !downloadedMapRef.current[t.id] && !inFlightDownloadsRef.current.has(t.id)
    );
    for (const track of missing) {
      await downloadTrack(track);
    }
  };

  const deleteDownloadedTrack = async (trackId: number) => {
    try {
      const nextMap = await removeDownloadedTrack(trackId);
      setDownloadedMap(nextMap);
      downloadedMapRef.current = nextMap;
    } catch (e) {
      console.log("İndirilen parça silme hatası:", e);
    }
  };

  const syncTrackSelection = (track: Track, recordPlay = true) => {
    currentTrackRef.current = track;
    setCurrentTrack(track);
    setCurrentTime(0);
    setDuration(track.duration_seconds || 0);

    if (recordPlay && lastRecordedTrackIdRef.current !== track.id) {
      lastRecordedTrackIdRef.current = track.id;
      recordTrackPlay(track.id, 0).catch(() => {});
    }
  };

  const attachPlaylistListeners = (playlist: AudioPlaylist, baseUrl: string) => {
    statusSubRef.current = playlist.addListener(
      "playlistStatusUpdate",
      (status: AudioPlaylistStatus) => {
        setIsPlaying(status.playing);
        setIsBuffering(status.isBuffering);
        setCurrentTime(status.currentTime || 0);
        if (status.duration > 0) {
          setDuration(status.duration);
        }
        if (status.didJustFinish) {
          setIsPlaying(false);
        }
      }
    );

    trackChangedSubRef.current = playlist.addListener("trackChanged", event => {
      const activeQueue = queueRef.current;
      const nextTrack = activeQueue[event.currentIndex];
      if (!nextTrack) return;

      syncTrackSelection(nextTrack, true);
      if (!isRunningInExpoGo()) {
        try {
          playlist.updateLockScreenMetadata(
            buildLockScreenMetadata(nextTrack, baseUrl, downloadedMapRef.current)
          );
        } catch (e) {
          console.log("Kilit ekranı metadata güncelleme hatası:", e);
        }
      }
    });
  };

  const playTrack = async (track: Track, newQueue?: Track[]) => {
    try {
      const url = serverUrlRef.current || (await getServerUrl());
      serverUrlRef.current = url;
      setServerUrlState(url);

      const resolvedTrackUri = resolveHybridAudioUri(track, url, downloadedMapRef.current);
      if (!resolvedTrackUri) return;

      const rawQueue = newQueue
        ? newQueue
        : queueRef.current.some(t => t.id === track.id)
          ? queueRef.current
          : [...queueRef.current, track];

      const playableEntries = rawQueue
        .map(t => ({
          track: t,
          uri: resolveHybridAudioUri(t, url, downloadedMapRef.current),
        }))
        .filter((entry): entry is { track: Track; uri: string } => Boolean(entry.uri));

      if (playableEntries.length === 0) return;

      const existingPlaylist = playlistRef.current;
      const existingIndex = queueRef.current.findIndex(t => t.id === track.id);
      const naturalUris = playableEntries.map(e => e.uri);
      const shouldReuseQueue =
        Boolean(existingPlaylist) &&
        existingIndex !== -1 &&
        (!newQueue || areSameQueues(newQueue, queueRef.current)) &&
        (isShuffleRef.current
          ? queueWasShuffledRef.current &&
            areSameStringArrays(
              queueRef.current.map(
                t => resolveHybridAudioUri(t, url, downloadedMapRef.current) || ""
              ),
              activeStreamUrisRef.current
            )
          : areSameStringArrays(naturalUris, activeStreamUrisRef.current));

      if (existingPlaylist && shouldReuseQueue) {
        syncTrackSelection(track, true);
        if (!isRunningInExpoGo()) {
          existingPlaylist.setActiveForLockScreen(
            true,
            buildLockScreenMetadata(track, url, downloadedMapRef.current),
            LOCK_SCREEN_OPTIONS
          );
        }
        if (existingPlaylist.currentIndex === existingIndex) {
          await existingPlaylist.seekTo(0);
        } else {
          existingPlaylist.skipTo(existingIndex);
        }
        existingPlaylist.play();
        return;
      }

      const playableQueue = playableEntries.map(e => e.track);
      const orderedQueue = isShuffleRef.current
        ? shuffleWithLeadTrack(playableQueue, track)
        : playableQueue;
      queueWasShuffledRef.current = isShuffleRef.current;

      const targetIndex = Math.max(
        0,
        orderedQueue.findIndex(t => t.id === track.id)
      );

      disposePlaylist();

      const resolvedUris = orderedQueue.map(
        t => resolveHybridAudioUri(t, url, downloadedMapRef.current)!
      );

      queueRef.current = orderedQueue;
      setQueue(orderedQueue);
      activeStreamUrisRef.current = resolvedUris;
      lastRecordedTrackIdRef.current = null;

      const loopMode: AudioPlaylistLoopMode = isRepeatRef.current ? "single" : "none";
      const sources = orderedQueue.map((t, index) => ({
        uri: resolvedUris[index],
        name: t.title,
      }));

      const playlist = createAudioPlaylist({
        sources,
        updateInterval: 250,
        loop: loopMode,
      });
      playlistRef.current = playlist;

      attachPlaylistListeners(playlist, url);
      syncTrackSelection(track, true);
      setIsBuffering(true);

      if (!isRunningInExpoGo()) {
        playlist.setActiveForLockScreen(
          true,
          buildLockScreenMetadata(track, url, downloadedMapRef.current),
          LOCK_SCREEN_OPTIONS
        );
      }

      if (targetIndex > 0) {
        playlist.skipTo(targetIndex);
      }
      playlist.play();
    } catch (err) {
      console.log("Çalma hatası:", err);
    }
  };

  const togglePlay = () => {
    const playlist = playlistRef.current;
    if (!currentTrackRef.current || !playlist) return;

    if (isPlaying) {
      playlist.pause();
    } else {
      if (duration > 0 && currentTime >= duration - 0.5) {
        playlist.seekTo(0).catch(() => {});
      }
      playlist.play();
    }
  };

  const seekTo = async (seconds: number) => {
    const playlist = playlistRef.current;
    if (!playlist) return;
    try {
      await playlist.seekTo(seconds);
      setCurrentTime(seconds);
    } catch (e) {
      console.log("Seek hatası:", e);
    }
  };

  const skipNext = () => {
    const playlist = playlistRef.current;
    const activeQueue = queueRef.current;
    if (!playlist || activeQueue.length === 0) return;

    if (activeQueue.length === 1) {
      playlist.seekTo(0).catch(() => {});
      playlist.play();
      return;
    }

    const currentIdx = playlist.currentIndex;
    if (isShuffleRef.current && !queueWasShuffledRef.current) {
      let randomIdx = Math.floor(Math.random() * activeQueue.length);
      if (randomIdx === currentIdx) {
        randomIdx = (currentIdx + 1) % activeQueue.length;
      }
      playlist.skipTo(randomIdx);
      playlist.play();
      return;
    }

    if (currentIdx >= activeQueue.length - 1) {
      playlist.skipTo(0);
    } else {
      playlist.next();
    }
    playlist.play();
  };

  const skipPrevious = () => {
    const playlist = playlistRef.current;
    const activeQueue = queueRef.current;
    if (!playlist || activeQueue.length === 0) return;

    if (activeQueue.length === 1) {
      playlist.seekTo(0).catch(() => {});
      playlist.play();
      return;
    }

    if (playlist.currentIndex <= 0) {
      playlist.skipTo(activeQueue.length - 1);
    } else {
      playlist.previous();
    }
    playlist.play();
  };

  const toggleShuffle = () => {
    setIsShuffle(prev => {
      const next = !prev;
      isShuffleRef.current = next;
      return next;
    });
  };

  const toggleRepeat = () => {
    setIsRepeat(prev => {
      const next = !prev;
      isRepeatRef.current = next;
      if (playlistRef.current) {
        playlistRef.current.loop = next ? "single" : "none";
      }
      return next;
    });
  };

  const toggleLike = async (track: Track) => {
    try {
      const updated = await toggleLikeTrack(track.id);
      if (currentTrackRef.current && currentTrackRef.current.id === track.id) {
        const nextCurrent = { ...currentTrackRef.current, is_liked: updated.is_liked };
        currentTrackRef.current = nextCurrent;
        setCurrentTrack(nextCurrent);
      }
      const nextQueue = queueRef.current.map(t =>
        t.id === track.id ? { ...t, is_liked: updated.is_liked } : t
      );
      queueRef.current = nextQueue;
      setQueue(nextQueue);
    } catch (e) {
      console.log("Beğenme hatası:", e);
    }
  };

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        isPlaying,
        isBuffering,
        currentTime,
        duration,
        isShuffle,
        isRepeat,
        mode,
        isFullPlayerOpen,
        serverUrl,
        downloadedMap,
        downloadedTracks,
        totalDownloadedBytes,
        downloadProgress,
        isTrackDownloaded,
        getCoverUri,
        downloadTrack,
        downloadTracksBatch,
        deleteDownloadedTrack,
        playTrack,
        togglePlay,
        seekTo,
        skipNext,
        skipPrevious,
        toggleShuffle,
        toggleRepeat,
        setMode,
        openFullPlayer: () => setIsFullPlayerOpen(true),
        closeFullPlayer: () => setIsFullPlayerOpen(false),
        toggleLike,
        refreshServerUrl,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error("usePlayer must be used within PlayerProvider");
  }
  return context;
};
