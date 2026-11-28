import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowLeft,
  Bell,
  Bookmark,
  Cast,
  ChevronDown,
  ChevronRight,
  EllipsisVertical,
  Grid2X2,
  Headphones,
  Heart,
  History,
  Home,
  ListMusic,
  Mic,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat2,
  Search,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { Song } from "./types/Song";
import { useFastAlbumCovers } from "./hooks/useFastAlbumCovers";

type MainTab = "home" | "samples" | "search" | "library";
type Screen = MainTab | "history" | "player";

const BACKEND_URL = "http://localhost:8001";

interface BackendHomeFeed {
  mood: string | null;
  total_tracks: number;
  liked_count: number;
  speedDial: Song[];
  forgottenFavourites: Song[];
  quickPicks: Song[];
}

function mapBackendTrack(t: any): Song {
  return {
    id: `backend-${t.id}`,
    title: t.title,
    artist: t.artist,
    albumName: t.album || "Kişisel Arşiv",
    year: t.year || 2024,
    youtubeId: t.youtube_id || "",
    albumCover: t.cover_url ? `${BACKEND_URL}${t.cover_url}` : "",
    streamUrl: `${BACKEND_URL}${t.stream_url}`,
    duration: t.duration_seconds,
    isLiked: Boolean(t.is_liked),
  };
}

const initialSongs: Song[] = [
  { id: "s1", title: "Je te laisserai des mots", artist: "Patrick Watson", albumName: "Better in the Shade", year: 2022, youtubeId: "", albumCover: "" },
  { id: "s2", title: "Her Gece", artist: "Perdenin Ardındakiler", albumName: "Her Gece", year: 2021, youtubeId: "", albumCover: "" },
  { id: "s3", title: "Experience", artist: "Ludovico Einaudi", albumName: "In a Time Lapse", year: 2013, youtubeId: "", albumCover: "" },
  { id: "s4", title: "Butterflies (Piano Sonata)", artist: "Tony Anderson", albumName: "Butterflies", year: 2019, youtubeId: "", albumCover: "" },
  { id: "s5", title: "Love Story (Epic Dark Cinematic)", artist: "Elyan", albumName: "Love Story", year: 2023, youtubeId: "", albumCover: "" },
  { id: "s6", title: "Around the World (La La La La La)", artist: "nadsack", albumName: "Around the World", year: 2024, youtubeId: "", albumCover: "" },
  { id: "s7", title: "Interstellar (Main Theme) - Piano Version", artist: "Patrik Pietschmann", albumName: "Piano Covers", year: 2019, youtubeId: "", albumCover: "" },
  { id: "s8", title: "Interstellar X Experience", artist: "The Flaming Piano", albumName: "Cinematic Piano", year: 2023, youtubeId: "", albumCover: "" },
  { id: "s9", title: "Inception - Time (Piano Version)", artist: "Patrik Pietschmann", albumName: "Piano Covers", year: 2020, youtubeId: "", albumCover: "" },
  { id: "s10", title: "David Laid - Outside (slowed x reverb)", artist: "Yeah Buddy Gym", albumName: "Gym Edit", year: 2024, youtubeId: "", albumCover: "" },
  { id: "s11", title: "Shook Ones, Pt. II", artist: "Mobb Deep", albumName: "The Infamous", year: 1995, youtubeId: "", albumCover: "" },
  { id: "s12", title: "Fifth Disciple", artist: "La the Darkman", albumName: "Heist of the Century", year: 1998, youtubeId: "", albumCover: "" },
  { id: "s13", title: "My Heart Will Go On", artist: "Toms Mucenieks", albumName: "Piano Version", year: 2020, youtubeId: "", albumCover: "" },
  { id: "s14", title: "Sad Girl", artist: "Lana Del Rey", albumName: "Ultraviolence", year: 2014, youtubeId: "", albumCover: "" },
  { id: "s15", title: "Nothing Else Matters", artist: "Metallica", albumName: "Metallica", year: 1991, youtubeId: "", albumCover: "" },
  { id: "s16", title: "Bring Me to Life", artist: "Evanescence", albumName: "Fallen", year: 2003, youtubeId: "", albumCover: "" },
];

const navItems: Array<{ id: MainTab; label: string; icon: React.ElementType }> = [
  { id: "home", label: "Ana Sayfa", icon: Home },
  { id: "samples", label: "Örnekler", icon: Radio },
  { id: "search", label: "Ara", icon: Search },
  { id: "library", label: "Kitaplık", icon: Bookmark },
];

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function Cover({
  song,
  url,
  className = "",
  rounded = "rounded-lg",
}: {
  song: Song;
  url: string | null;
  className?: string;
  rounded?: string;
}) {
  return (
    <div className={`relative shrink-0 overflow-hidden bg-[#202020] ${rounded} ${className}`}>
      {url ? (
        <img src={url} alt={`${song.title} cover`} className="h-full w-full object-cover" draggable={false} />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_25%_20%,#484848,transparent_45%),linear-gradient(145deg,#242424,#0d0d0d)]">
          <Headphones className="h-7 w-7 text-white/25" />
        </div>
      )}
    </div>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-[#ff0a3d] shadow-[0_0_18px_rgba(255,10,61,.18)]">
        <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
      </span>
      <span className="text-[25px] font-extrabold tracking-[-0.055em]">Music App</span>
    </div>
  );
}

function Avatar() {
  return (
    <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border border-white/10 bg-[radial-gradient(circle_at_30%_30%,#8c8c8c,#191919_55%,#000)] text-[10px] font-bold tracking-widest">
      TA
    </div>
  );
}

function SongRow({
  song,
  cover,
  onSelect,
  onLikePress,
  isCurrentlyPlaying = false,
  compact = false,
}: {
  song: Song;
  cover: string | null;
  onSelect: () => void;
  onLikePress?: () => void;
  isCurrentlyPlaying?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex w-full items-center gap-3 rounded-md px-1 py-2 text-left transition hover:bg-white/[0.06]">
      <button onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <div className="relative shrink-0">
          <Cover song={song} url={cover} className={compact ? "h-12 w-12" : "h-14 w-14"} rounded="rounded-sm" />
          {isCurrentlyPlaying && (
            <span className="absolute inset-0 flex items-center justify-center rounded-sm bg-black/60 text-xs font-bold text-[#ff0a3d]">
              ▶
            </span>
          )}
        </div>
        <span className="min-w-0 flex-1">
          <span className={`line-clamp-1 text-[15px] font-semibold leading-tight ${isCurrentlyPlaying ? "text-[#ff0a3d]" : "text-white"}`}>
            {song.title}
          </span>
          <span className="mt-1 block truncate text-[13px] text-white/55">{song.artist}{song.year ? ` · ${song.year}` : ""}</span>
        </span>
      </button>
      {onLikePress && (
        <button
          onClick={onLikePress}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/75 hover:bg-white/10"
          title={song.isLiked ? "Beğeniyi kaldır" : "Beğen"}
        >
          <Heart className={`h-4 w-4 ${song.isLiked ? "fill-[#ff0a3d] text-[#ff0a3d]" : "text-white/55"}`} />
        </button>
      )}
      <EllipsisVertical className="h-5 w-5 shrink-0 text-white/55" />
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [lastTab, setLastTab] = useState<MainTab>("home");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [backendSongs, setBackendSongs] = useState<Song[]>([]);
  const [homeFeed, setHomeFeed] = useState<BackendHomeFeed | null>(null);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [selectedSong, setSelectedSong] = useState<Song>(initialSongs[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [liked, setLiked] = useState(false);
  const [query, setQuery] = useState("");
  const [libraryFilter, setLibraryFilter] = useState("Playlists");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Canlı backend ana sayfa ve parça verilerini çek
  const loadBackendHome = async (mood: string | null = selectedMood) => {
    try {
      const qs = mood ? `?mood=${encodeURIComponent(mood)}` : "";
      const [homeRes, tracksRes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/v1/home${qs}`),
        fetch(`${BACKEND_URL}/api/v1/tracks`),
      ]);
      if (homeRes.ok) {
        const homeData = await homeRes.json();
        const mappedHome: BackendHomeFeed = {
          mood: homeData.mood ?? null,
          total_tracks: homeData.total_tracks ?? 0,
          liked_count: homeData.liked_count ?? 0,
          speedDial: (homeData.speed_dial || []).map(mapBackendTrack),
          forgottenFavourites: (homeData.forgotten_favourites || []).map(mapBackendTrack),
          quickPicks: (homeData.quick_picks || []).map(mapBackendTrack),
        };
        setHomeFeed(mappedHome);
        setBackendConnected(true);

        if (tracksRes.ok) {
          const tracksData = await tracksRes.json();
          const items = Array.isArray(tracksData) ? tracksData : tracksData.items || [];
          const mappedTracks = items.map(mapBackendTrack);
          setBackendSongs(mappedTracks);
          if (mappedTracks.length > 0) {
            setSelectedSong(prev => (prev.id.startsWith("backend-") ? prev : mappedTracks[0]));
          }
        } else if (mappedHome.quickPicks.length > 0) {
          setBackendSongs(mappedHome.quickPicks);
        }
      } else {
        setBackendConnected(false);
      }
    } catch (err) {
      console.warn("Backend verisi alınamadı, demo veriler devrede:", err);
      setBackendConnected(false);
    }
  };

  useEffect(() => {
    loadBackendHome(selectedMood);
  }, [selectedMood]);

  const allSongs = useMemo(() => {
    return backendConnected ? backendSongs : initialSongs;
  }, [backendConnected, backendSongs]);

  const toggleLikeSong = async (song: Song) => {
    if (song.id.startsWith("backend-")) {
      const numericId = song.id.replace("backend-", "");
      try {
        const res = await fetch(`${BACKEND_URL}/api/v1/tracks/${numericId}/like`, { method: "POST" });
        if (res.ok) {
          await loadBackendHome(selectedMood);
          if (selectedSong.id === song.id) {
            setLiked(v => !v);
          }
          return;
        }
      } catch (e) {
        console.warn("Beğenme güncellenemedi:", e);
      }
    }
    if (selectedSong.id === song.id) setLiked(v => !v);
  };

  const selectedIndex = Math.max(0, allSongs.findIndex(song => song.id === selectedSong.id));
  const { getCover } = useFastAlbumCovers({ songs: allSongs, centerIndex: selectedIndex, preloadRadius: 8 });

  const searchResults = useMemo(() => {
    const value = query.toLowerCase().trim();
    if (!value) return allSongs.slice(0, 10);
    return allSongs.filter(song => `${song.title} ${song.artist}`.toLowerCase().includes(value));
  }, [query, allSongs]);

  const openTab = (tab: MainTab) => {
    if (tab !== "search") setLastTab(tab);
    setScreen(tab);
  };

  const playSong = (song: Song, expand = false) => {
    setSelectedSong(song);
    setIsPlaying(true);
    if (expand) setScreen("player");

    if (audioRef.current) {
      if (song.streamUrl) {
        audioRef.current.src = song.streamUrl;
        audioRef.current.play().catch(e => console.log("Oynatma hatası:", e));
      } else {
        // Mock şarkılarda ses yok, sadece simüle et
        audioRef.current.pause();
      }
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      if (selectedSong.streamUrl) {
        if (!audioRef.current.src || !audioRef.current.src.includes(selectedSong.streamUrl)) {
          audioRef.current.src = selectedSong.streamUrl;
        }
        audioRef.current.play().catch(e => console.log("Oynatma hatası:", e));
      }
      setIsPlaying(true);
    }
  };

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const skip = (direction: -1 | 1) => {
    const index = (selectedIndex + direction + allSongs.length) % allSongs.length;
    playSong(allSongs[index]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${BACKEND_URL}/api/v1/tracks/upload`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const newTrack = await res.json();
        await loadBackendHome(selectedMood);
        alert(`"${newTrack.title}" başarıyla yüklendi ve eklendi!`);
      } else {
        alert("Yükleme başarısız oldu.");
      }
    } catch (err) {
      alert("Sunucuya bağlanırken hata oluştu.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const showChrome = screen !== "player";

  return (
    <div className="min-h-dvh bg-black font-sans text-white">
      {/* Gizli Ses Öğesi */}
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
            setDuration(audioRef.current.duration || selectedSong.duration || 0);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || selectedSong.duration || 0);
          }
        }}
        onEnded={() => skip(1)}
      />

      {/* Gizli Dosya Yükleme Inputu */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="audio/*"
        className="hidden"
      />

      <div className="mx-auto min-h-dvh w-full max-w-[520px] bg-black pb-40">
        {screen === "home" && (
          <HomeScreen
            getCover={getCover}
            onPlay={playSong}
            onLike={toggleLikeSong}
            currentSongId={selectedSong.id}
            selectedMood={selectedMood}
            onSelectMood={setSelectedMood}
            homeFeed={homeFeed}
            backendConnected={backendConnected}
            onOpenSearch={() => openTab("search")}
            onUpload={() => fileInputRef.current?.click()}
          />
        )}
        {screen === "library" && (
          <LibraryScreen
            getCover={getCover}
            filter={libraryFilter}
            onFilter={setLibraryFilter}
            onHistory={() => setScreen("history")}
            onSearch={() => openTab("search")}
            onPlay={playSong}
            onUpload={() => fileInputRef.current?.click()}
          />
        )}
        {screen === "history" && (
          <HistoryScreen
            getCover={getCover}
            onBack={() => setScreen("library")}
            onSearch={() => openTab("search")}
            onPlay={playSong}
          />
        )}
        {screen === "search" && (
          <SearchScreen
            query={query}
            setQuery={setQuery}
            results={searchResults}
            getCover={getCover}
            onBack={() => setScreen(lastTab === "search" ? "home" : lastTab)}
            onPlay={playSong}
          />
        )}
        {screen === "samples" && <SamplesScreen getCover={getCover} onPlay={playSong} />}
        {screen === "player" && (
          <PlayerScreen
            song={selectedSong}
            cover={getCover(selectedSong)}
            playing={isPlaying}
            liked={liked}
            currentTime={currentTime}
            duration={duration || selectedSong.duration || 0}
            onSeek={seek}
            onBack={() => setScreen(lastTab)}
            onToggle={togglePlay}
            onLike={() => setLiked(value => !value)}
            onSkip={skip}
          />
        )}
      </div>

      {showChrome && (
        <>
          <MiniPlayer
            song={selectedSong}
            cover={getCover(selectedSong)}
            playing={isPlaying}
            currentTime={currentTime}
            duration={duration || selectedSong.duration || 0}
            onOpen={() => setScreen("player")}
            onToggle={togglePlay}
          />
          <BottomNav active={screen as MainTab} onChange={openTab} />
        </>
      )}
    </div>
  );
}

function HomeScreen({
  getCover,
  onPlay,
  onLike,
  currentSongId,
  selectedMood,
  onSelectMood,
  homeFeed,
  backendConnected,
  onOpenSearch,
  onUpload,
}: {
  getCover: (song: Song) => string | null;
  onPlay: (song: Song, expand?: boolean) => void;
  onLike: (song: Song) => void;
  currentSongId: string;
  selectedMood: string | null;
  onSelectMood: (mood: string | null) => void;
  homeFeed: BackendHomeFeed | null;
  backendConnected: boolean;
  onOpenSearch: () => void;
  onUpload: () => void;
}) {
  const moods = ["Sad", "Relax", "Energise", "Sleep", "Commute", "Feel good", "Workout"];

  const speedDial = backendConnected ? (homeFeed?.speedDial ?? []) : initialSongs.slice(0, 9);
  const forgottenFavourites = backendConnected
    ? (homeFeed?.forgottenFavourites ?? [])
    : initialSongs.slice(0, 6);
  const quickPicks = backendConnected ? (homeFeed?.quickPicks ?? []) : initialSongs;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-black/95 px-4 pb-2.5 pt-[max(14px,env(safe-area-inset-top))] backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3.5">
            <button onClick={onOpenSearch} className="p-1 text-white/90 hover:text-white" title="Ara">
              <Search className="h-[22px] w-[22px]" />
            </button>
            <button
              onClick={onUpload}
              className="flex items-center gap-1 rounded-full bg-[#1F1F1F] border border-white/10 px-2.5 py-1 text-xs font-semibold text-white/90 hover:bg-white/15 transition"
              title="Bilgisayardan MP3 Yükle"
            >
              <Upload className="h-3.5 w-3.5" /> MP3
            </button>
            <Avatar />
          </div>
        </div>

        <div className="mt-3.5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            onClick={() => onSelectMood(null)}
            className={`shrink-0 rounded-lg border px-3.5 py-1.5 text-[13px] font-semibold transition ${
              !selectedMood
                ? "border-white bg-white text-black font-bold"
                : "border-[#2E2E2E] bg-[#1F1F1F] text-white hover:bg-[#2B2B2B]"
            }`}
          >
            Tümü
          </button>
          {moods.map(mood => {
            const isActive = selectedMood?.toLowerCase() === mood.toLowerCase();
            return (
              <button
                key={mood}
                onClick={() => onSelectMood(isActive ? null : mood)}
                className={`shrink-0 rounded-lg border px-3.5 py-1.5 text-[13px] font-semibold transition ${
                  isActive
                    ? "border-white bg-white text-black font-bold"
                    : "border-[#2E2E2E] bg-[#1F1F1F] text-white hover:bg-[#2B2B2B]"
                }`}
              >
                {mood}
              </button>
            );
          })}
        </div>
      </header>

      {!backendConnected && (
        <div className="mx-4 mt-3 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
          Backend (:8001) bağlantısı kurulamadı; şu an demo şarkılar gösteriliyor.
        </div>
      )}

      {quickPicks.length === 0 ? (
        <div className="flex min-h-[55vh] flex-col items-center justify-center px-8 text-center">
          <p className="text-lg font-bold text-white">
            {selectedMood ? `${selectedMood} için parça bulunamadı` : "Henüz müzik eklenmemiş"}
          </p>
          <p className="mt-2 text-[13px] text-white/55 leading-relaxed">
            {selectedMood
              ? "Farklı bir ruh hali seçebilir veya Tümü filtresine dönebilirsiniz."
              : "Sağ üstteki MP3 butonundan veya import scripti ile müzik ekleyebilirsiniz."}
          </p>
        </div>
      ) : (
        <>
          {/* Speed Dial Bölümü */}
          {speedDial.length > 0 && (
            <section className="overflow-hidden border-b border-white/[0.06] bg-[#0B1113] bg-[radial-gradient(circle_at_88%_0%,rgba(26,100,108,.28),transparent_44%),radial-gradient(circle_at_15%_30%,rgba(101,88,31,.2),transparent_44%)] px-4 pb-4 pt-3.5">
              <div className="mb-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-[#1E2629] text-[10px] font-extrabold">
                    TA
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.09em] text-gray-400">
                      TURAN ASKEROV
                    </p>
                    <h1 className="text-[22px] font-extrabold tracking-[-0.03em]">Speed dial</h1>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-white/75" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {speedDial.map((song, index) => {
                  const isPlayingThis = currentSongId === song.id;
                  const isHighlighted = isPlayingThis || index === 0;
                  return (
                    <button
                      key={song.id}
                      onClick={() => onPlay(song)}
                      className={`relative aspect-square overflow-hidden rounded-lg bg-[#1A1A1A] text-left transition ${
                        isPlayingThis
                          ? "ring-2 ring-[#ff0a3d]"
                          : isHighlighted
                            ? "ring-2 ring-white"
                            : ""
                      }`}
                    >
                      <Cover song={song} url={getCover(song)} className="h-full w-full" rounded="rounded-lg" />
                      {song.isLiked && (
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-black/55 p-1">
                          <Bookmark className="h-3 w-3 fill-white text-white" />
                        </span>
                      )}
                      <span className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-1">
                        <span className="block truncate text-[12px] font-bold text-white">{song.title}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex justify-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
                <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
              </div>
            </section>
          )}

          {/* Tekrar Dinle */}
          {forgottenFavourites.length > 0 && (
            <section className="mt-5">
              <h2 className="px-4 text-[21px] font-extrabold tracking-[-0.02em]">Tekrar Dinle</h2>
              <div className="mt-3 flex gap-3.5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {forgottenFavourites.map(song => (
                  <button
                    key={song.id}
                    onClick={() => onPlay(song)}
                    className="w-[152px] shrink-0 text-left"
                  >
                    <Cover song={song} url={getCover(song)} className="aspect-square w-full" rounded="rounded-lg" />
                    <p className="mt-2 truncate text-[14px] font-bold text-white">{song.title}</p>
                    <p className="mt-0.5 truncate text-[12px] text-gray-400">Şarkı · {song.artist}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Hızlı Seçimler */}
          <section className="mt-6 px-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[21px] font-extrabold tracking-[-0.02em]">
                {selectedMood ? `${selectedMood} Parçaları` : "Hızlı Seçimler"}
              </h2>
              <button
                onClick={() => quickPicks[0] && onPlay(quickPicks[0])}
                className="rounded-full border border-white/25 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10"
              >
                Tümünü Çal
              </button>
            </div>
            <div className="space-y-0.5">
              {quickPicks.map(song => (
                <SongRow
                  key={song.id}
                  song={song}
                  cover={getCover(song)}
                  onSelect={() => onPlay(song)}
                  onLikePress={() => onLike(song)}
                  isCurrentlyPlaying={currentSongId === song.id}
                  compact
                />
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}

function SearchScreen({
  query,
  setQuery,
  results,
  getCover,
  onBack,
  onPlay,
}: {
  query: string;
  setQuery: (value: string) => void;
  results: Song[];
  getCover: (song: Song) => string | null;
  onBack: () => void;
  onPlay: (song: Song) => void;
}) {
  const recent = ["experience interstellar piano", "interstellar piano", "experience", "time piano", "her gece", "piano tutorial"];
  return (
    <div className="min-h-dvh px-5 pb-40 pt-[max(18px,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <div className="flex h-14 min-w-0 flex-1 items-center rounded-full bg-[#202020] px-4">
          <button onClick={onBack}><ArrowLeft className="h-6 w-6" /></button>
          <input
            autoFocus
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Type to search"
            className="min-w-0 flex-1 bg-transparent px-4 text-lg font-semibold outline-none placeholder:text-white/55"
          />
          {query ? <button onClick={() => setQuery("")}><X className="h-5 w-5" /></button> : <Mic className="h-6 w-6" />}
        </div>
        <button className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#202020]"><Sparkles className="h-6 w-6" /></button>
      </div>

      <h1 className="mt-7 text-lg font-medium text-white/60">{query ? "Search results" : "Recent searches"}</h1>
      {!query && (
        <>
          <div className="mt-4 flex gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {initialSongs.slice(6, 9).map(song => (
              <button key={song.id} onClick={() => onPlay(song)} className="w-[180px] shrink-0 text-left">
                <Cover song={song} url={getCover(song)} className="aspect-video w-full" rounded="rounded-sm" />
                <p className="mt-2 truncate text-sm font-semibold">{song.title}</p>
              </button>
            ))}
          </div>
          <div className="mt-4">
            {recent.map(text => (
              <button key={text} onClick={() => setQuery(text)} className="flex w-full items-center gap-5 py-3.5 text-left">
                <History className="h-6 w-6 shrink-0" />
                <span className="flex-1 text-[15px]">{text}</span>
                <ArrowDown className="h-5 w-5 rotate-45" />
              </button>
            ))}
          </div>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[{ icon: Sparkles, label: "New releases" }, { icon: TrendingUp, label: "Charts" }, { icon: Heart, label: "Moods and genres" }].map(item => (
              <button key={item.label} className="flex aspect-[.9] flex-col justify-between rounded-2xl bg-[#202020] p-4 text-left">
                <item.icon className="h-5 w-5" />
                <span className="text-base font-bold leading-tight">{item.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {query && <div className="mt-3">{results.map(song => <SongRow key={song.id} song={song} cover={getCover(song)} onSelect={() => onPlay(song)} />)}</div>}
    </div>
  );
}

function LibraryScreen({
  getCover,
  filter,
  onFilter,
  onHistory,
  onSearch,
  onPlay,
  onUpload,
}: {
  getCover: (song: Song) => string | null;
  filter: string;
  onFilter: (value: string) => void;
  onHistory: () => void;
  onSearch: () => void;
  onPlay: (song: Song) => void;
  onUpload?: () => void;
}) {
  const filters = ["Downloads", "Playlists", "Songs", "Albums", "Artists"];
  return (
    <div className="px-5 pt-[max(20px,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-[-0.04em]">Library</h1>
        <div className="flex items-center gap-5">
          <button onClick={onHistory}><History className="h-7 w-7" /></button>
          <button onClick={onSearch}><Search className="h-7 w-7" /></button>
          <Avatar />
        </div>
      </header>
      <div className="mt-5 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {filters.map(item => <button key={item} onClick={() => onFilter(item)} className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-semibold ${filter === item ? "bg-white text-black" : "bg-[#202020]"}`}>{item}</button>)}
      </div>
      <div className="mt-7 flex items-center justify-between text-sm font-semibold text-white/60">
        <button className="flex items-center gap-2">Recently played <ChevronDown className="h-5 w-5" /></button>
        <Grid2X2 className="h-5 w-5" />
      </div>
      <div className="mt-4">
        {initialSongs.slice(0, 9).map((song, index) => (
          <div key={song.id} className={index === 1 ? "-mx-5 bg-[#202020] px-5" : ""}>
            <SongRow song={song} cover={getCover(song)} onSelect={() => onPlay(song)} />
          </div>
        ))}
      </div>
      <button
        onClick={onUpload}
        className="fixed bottom-40 right-[max(22px,calc((100vw-520px)/2+22px))] z-20 flex h-14 items-center gap-3 rounded-full bg-white px-6 text-lg font-bold text-black shadow-2xl active:scale-95 transition"
      >
        <Plus className="h-7 w-7" /> MP3 Yükle
      </button>
    </div>
  );
}

function HistoryScreen({ getCover, onBack, onSearch, onPlay }: { getCover: (song: Song) => string | null; onBack: () => void; onSearch: () => void; onPlay: (song: Song) => void }) {
  return (
    <div className="px-5 pt-[max(20px,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between">
        <button onClick={onBack}><ArrowLeft className="h-7 w-7" /></button>
        <h1 className="mr-auto ml-6 text-[26px] font-bold">History</h1>
        <button onClick={onSearch}><Search className="h-7 w-7" /></button>
        <div className="ml-5"><Avatar /></div>
      </header>
      <h2 className="mb-4 mt-8 text-[27px] font-bold">Yesterday</h2>
      {initialSongs.slice(6, 10).map(song => <SongRow key={song.id} song={song} cover={getCover(song)} onSelect={() => onPlay(song)} />)}
      <h2 className="mb-4 mt-9 text-[27px] font-bold">This week</h2>
      {initialSongs.slice(9, 16).map(song => <SongRow key={song.id} song={song} cover={getCover(song)} onSelect={() => onPlay(song)} />)}
    </div>
  );
}

function PlayerScreen({
  song,
  cover,
  playing,
  liked,
  currentTime,
  duration,
  onSeek,
  onBack,
  onToggle,
  onLike,
  onSkip,
}: {
  song: Song;
  cover: string | null;
  playing: boolean;
  liked: boolean;
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  onBack: () => void;
  onToggle: () => void;
  onLike: () => void;
  onSkip: (direction: -1 | 1) => void;
}) {
  return (
    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }} className="relative flex min-h-dvh flex-col overflow-hidden bg-[#11110d] px-6 pb-8 pt-[max(18px,env(safe-area-inset-top))]">
      {cover && <img src={cover} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-20 blur-[90px]" />}
      <header className="relative flex items-center justify-between">
        <button onClick={onBack}><ChevronDown className="h-7 w-7" /></button>
        <div className="flex rounded-full bg-black/50 p-1">
          <button className="grid h-10 w-12 place-items-center rounded-full bg-white/15"><Headphones className="h-5 w-5" /></button>
          <button className="grid h-10 w-12 place-items-center"><Play className="h-5 w-5" /></button>
        </div>
        <div className="flex gap-4"><Cast className="h-6 w-6" /><EllipsisVertical className="h-6 w-6" /></div>
      </header>

      <div className="relative flex flex-1 flex-col justify-center">
        <Cover song={song} url={cover} className="mx-auto aspect-square w-full max-w-[430px] shadow-2xl" rounded="rounded-2xl" />
        <button className="mt-7 flex items-center gap-2 text-left">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[26px] font-bold tracking-[-0.04em]">{song.title}</span>
            <span className="mt-1 block text-[16px] text-white/60">{song.artist}</span>
          </span>
          <ChevronRight className="h-6 w-6 text-white/55" />
        </button>

        <div className="mt-6 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button onClick={onLike} className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-4 py-2.5"><ThumbsUp className={`h-5 w-5 ${liked ? "fill-white" : ""}`} /> Beğen</button>
          <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10"><ThumbsDown className="h-5 w-5" /></button>
          <button className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-4 py-2.5"><ListMusic className="h-5 w-5" /> Şarkı Sözü</button>
          <button className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-4 py-2.5"><Share2 className="h-5 w-5" /> Paylaş</button>
        </div>

        {/* Gerçek Ses Çubuğu (Interactive Seekbar) */}
        <div className="mt-8">
          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 100}
            step={0.1}
            value={currentTime}
            onChange={e => onSeek(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-[#ff0a3d]"
          />
          <div className="mt-2 flex justify-between text-xs text-white/55 font-mono">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <Shuffle className="h-6 w-6 text-white/70" />
          <button onClick={() => onSkip(-1)}><SkipBack className="h-9 w-9 fill-white" /></button>
          <button onClick={onToggle} className="grid h-[78px] w-[78px] place-items-center rounded-full bg-white text-black active:scale-95 transition">
            {playing ? <Pause className="h-9 w-9 fill-black" /> : <Play className="ml-1 h-9 w-9 fill-black" />}
          </button>
          <button onClick={() => onSkip(1)}><SkipForward className="h-9 w-9 fill-white" /></button>
          <Repeat2 className="h-6 w-6 text-white/70" />
        </div>
      </div>
      <div className="relative mx-auto h-1 w-24 rounded-full bg-white/25" />
    </motion.div>
  );
}

function SamplesScreen({ getCover, onPlay }: { getCover: (song: Song) => string | null; onPlay: (song: Song) => void }) {
  return (
    <div className="px-5 pt-[max(20px,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between"><h1 className="text-[28px] font-bold">Samples</h1><Avatar /></div>
      <p className="mt-1 text-sm text-white/55">Quick picks based on your listening</p>
      <div className="mt-6 space-y-4">
        {initialSongs.slice(2, 8).map(song => (
          <button key={song.id} onClick={() => onPlay(song)} className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl text-left">
            <Cover song={song} url={getCover(song)} className="h-full w-full" rounded="rounded-2xl" />
            <span className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/10" />
            <span className="absolute inset-x-5 bottom-5"><span className="block text-xl font-bold">{song.title}</span><span className="text-sm text-white/65">{song.artist}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}

function MiniPlayer({
  song,
  cover,
  playing,
  currentTime,
  duration,
  onOpen,
  onToggle,
}: {
  song: Song;
  cover: string | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed inset-x-0 bottom-[70px] z-40 mx-auto w-full max-w-[520px] border-t border-white/[0.06] bg-[#202020]">
      <button onClick={onOpen} className="flex h-[70px] w-full items-center gap-3 px-5 text-left">
        <Cover song={song} url={cover} className="h-12 w-12" rounded="rounded-sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{song.title}</span>
          <span className="block truncate text-xs text-white/55">{song.artist}</span>
        </span>
        <Cast className="h-6 w-6 shrink-0" />
        <span
          role="button"
          tabIndex={0}
          onClick={event => {
            event.stopPropagation();
            onToggle();
          }}
          className="grid h-10 w-10 place-items-center"
        >
          {playing ? <Pause className="h-7 w-7 fill-white" /> : <Play className="h-7 w-7 fill-white" />}
        </span>
      </button>
      {/* İlerleme Çubuğu */}
      <div className="h-0.5 bg-white/10 w-full">
        <div
          className="h-full bg-[#ff0a3d] transition-all"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
}

function BottomNav({ active, onChange }: { active: MainTab; onChange: (tab: MainTab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto flex h-[70px] w-full max-w-[520px] border-t border-white/10 bg-[#181818] pb-[env(safe-area-inset-bottom)]">
      {navItems.map(item => {
        const Icon = item.icon;
        const selected = active === item.id;
        return (
          <button key={item.id} onClick={() => onChange(item.id)} className={`flex flex-1 flex-col items-center justify-center gap-1 text-[10px] ${selected ? "text-white" : "text-white/80"}`}>
            <Icon className={`h-6 w-6 ${selected && item.id !== "search" ? "fill-white/90" : ""}`} />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
