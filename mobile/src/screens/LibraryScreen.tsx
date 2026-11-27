import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchTracks, fetchPlaylists } from "../services/api";
import { SongRow } from "../components/SongRow";
import { usePlayer } from "../context/PlayerContext";

type LibraryFilter = "playlists" | "liked";

export const LibraryScreen: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<LibraryFilter>("liked");
  const { currentTrack, playTrack, toggleLike, serverUrl } = usePlayer();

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
      <View style={styles.filterRow}>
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
            Beğenilen Şarkılar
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
      </View>

      {/* İçerik */}
      {activeFilter === "liked" ? (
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
      ) : (
        loadingPlaylists ? (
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
        )
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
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
