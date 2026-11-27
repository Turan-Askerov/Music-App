import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchTracks, fetchPlaylists } from "../services/api";
import { formatBytes } from "../services/offlineStorage";
import { SongRow } from "../components/SongRow";
import { usePlayer } from "../context/PlayerContext";

type LibraryFilter = "downloads" | "liked" | "playlists";

export const LibraryScreen: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<LibraryFilter>("downloads");
  const {
    currentTrack,
    playTrack,
    toggleLike,
    serverUrl,
    downloadedTracks,
    totalDownloadedBytes,
  } = usePlayer();

  const { data: likedTracks = [], isLoading: loadingLiked } = useQuery({
    queryKey: ["tracks", "liked", serverUrl],
    queryFn: () => fetchTracks({ liked: true }),
    enabled: Boolean(serverUrl) && activeFilter === "liked",
  });

  const { data: playlists = [], isLoading: loadingPlaylists } = useQuery({
    queryKey: ["playlists", serverUrl],
    queryFn: fetchPlaylists,
    enabled: Boolean(serverUrl) && activeFilter === "playlists",
  });

  return (
    <View style={styles.container}>
      {/* Filtre Butonları */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        <TouchableOpacity
          style={[styles.filterChip, activeFilter === "downloads" && styles.activeFilterChip]}
          onPress={() => setActiveFilter("downloads")}
        >
          <Ionicons
            name="arrow-down-circle"
            size={14}
            color={activeFilter === "downloads" ? "#000000" : "#22C55E"}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.filterText,
              activeFilter === "downloads" && styles.activeFilterText,
            ]}
          >
            İndirilenler ({downloadedTracks.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === "liked" && styles.activeFilterChip]}
          onPress={() => setActiveFilter("liked")}
        >
          <Ionicons
            name="heart"
            size={14}
            color={activeFilter === "liked" ? "#000000" : "#FFFFFF"}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.filterText,
              activeFilter === "liked" && styles.activeFilterText,
            ]}
          >
            Beğenilenler
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterChip, activeFilter === "playlists" && styles.activeFilterChip]}
          onPress={() => setActiveFilter("playlists")}
        >
          <Ionicons
            name="list"
            size={14}
            color={activeFilter === "playlists" ? "#000000" : "#FFFFFF"}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.filterText,
              activeFilter === "playlists" && styles.activeFilterText,
            ]}
          >
            Çalma Listeleri
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* İçerik */}
      {activeFilter === "downloads" ? (
        downloadedTracks.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons name="cloud-offline-outline" size={48} color="#555555" />
            <Text style={styles.emptyTitle}>Henüz indirilen şarkı yok</Text>
            <Text style={styles.emptySubtitle}>
              İnternetsiz dinlemek için şarkıların yanındaki indirme (↓) simgesine dokunun.
            </Text>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <View style={styles.downloadsHeader}>
              <Text style={styles.downloadsMeta}>
                {downloadedTracks.length} parça · {formatBytes(totalDownloadedBytes)}
              </Text>
              <TouchableOpacity
                style={styles.playAllButton}
                onPress={() => playTrack(downloadedTracks[0], downloadedTracks)}
              >
                <Ionicons name="play" size={14} color="#000000" style={{ marginRight: 4 }} />
                <Text style={styles.playAllText}>Tümünü Çal</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={downloadedTracks}
              keyExtractor={item => String(item.id)}
              renderItem={({ item }) => (
                <SongRow
                  track={item}
                  serverUrl={serverUrl}
                  onPress={() => playTrack(item, downloadedTracks)}
                  onLikePress={() => toggleLike(item)}
                  isCurrentlyPlaying={currentTrack?.id === item.id}
                />
              )}
              contentContainerStyle={styles.listContent}
            />
          </View>
        )
      ) : activeFilter === "liked" ? (
        loadingLiked ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color="#FF0A3D" />
          </View>
        ) : likedTracks.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons name="heart-dislike-outline" size={48} color="#555555" />
            <Text style={styles.emptyTitle}>Henüz beğenilen şarkı yok</Text>
            <Text style={styles.emptySubtitle}>
              Beğendiğiniz şarkıları favorilere eklemek için kalp simgesine dokunun.
            </Text>
          </View>
        ) : (
          <FlatList
            data={likedTracks}
            keyExtractor={item => String(item.id)}
            renderItem={({ item }) => (
              <SongRow
                track={item}
                serverUrl={serverUrl}
                onPress={() => playTrack(item, likedTracks)}
                onLikePress={() => toggleLike(item)}
                isCurrentlyPlaying={currentTrack?.id === item.id}
              />
            )}
            contentContainerStyle={styles.listContent}
          />
        )
      ) : loadingPlaylists ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color="#FF0A3D" />
        </View>
      ) : playlists.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="folder-open-outline" size={48} color="#555555" />
          <Text style={styles.emptyTitle}>Çalma listesi bulunamadı</Text>
        </View>
      ) : (
        <FlatList
          data={playlists}
          keyExtractor={item => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.playlistRow}>
              <View style={styles.playlistIcon}>
                <Ionicons name="musical-notes" size={24} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.playlistName}>{item.name}</Text>
                <Text style={styles.playlistMeta}>{item.track_count} parça</Text>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#1F1F1F",
    borderWidth: 1,
    borderColor: "#333333",
  },
  activeFilterChip: {
    backgroundColor: "#FFFFFF",
    borderColor: "#FFFFFF",
  },
  filterText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#000000",
    fontWeight: "700",
  },
  downloadsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  downloadsMeta: {
    color: "#AAAAAA",
    fontSize: 13,
    fontWeight: "600",
  },
  playAllButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  playAllText: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "700",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    marginTop: 12,
  },
  emptySubtitle: {
    color: "#888888",
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  listContent: {
    paddingBottom: 20,
  },
  playlistRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  playlistIcon: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: "#222222",
    alignItems: "center",
    justifyContent: "center",
  },
  playlistName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  playlistMeta: {
    color: "#888888",
    fontSize: 13,
    marginTop: 2,
  },
});
