export interface Track {
  id: number;
  title: string;
  artist: string;
  album: string | null;
  year: number | null;
  genre: string | null;
  mood: string | null;
  duration_seconds: number;
  file_size_bytes: number;
  mime_type: string;
  cover_url: string | null;
  stream_url: string;
  has_video: boolean;
  video_url: string | null;
  youtube_id: string | null;
  play_count: number;
  is_liked: boolean;
  created_at: string;
}

export type MainTab = "home" | "samples" | "search" | "library" | "settings";

export interface Playlist {
  id: number;
  name: string;
  description: string | null;
  cover_url: string | null;
  track_count: number;
  created_at: string;
}

export interface HomeFeed {
  mood: string | null;
  total_tracks: number;
  liked_count: number;
  speed_dial: Track[];
  forgotten_favourites: Track[];
  quick_picks: Track[];
  playlists: Playlist[];
}
