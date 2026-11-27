import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { MoodChips } from "../components/MoodChips";
import { SongRow } from "../components/SongRow";
import { fetchTracks } from "../services/api";
import { usePlayer } from "../context/PlayerContext";

export const HomeScreen: React.FC = () => {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const {
    currentTrack,
    playTrack,
    toggleLike,
    serverUrl,
    downloadedTracks,
    isTrackDownloaded,
    downloadTracksBatch,
  } = usePlayer();

  const { data: tracks = [], isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["tracks", selectedMood, serverUrl],
    queryFn: () => fetchTracks({ mood: selectedMood || undefined }),
    enabled: Boolean(serverUrl),
  });

  const hasUndownloaded = tracks.some(t => !isTrackDownloaded(t.id));

  return (
    <View style={styles.container}>
      <MoodChips selectedMood={selectedMood} onSelectMood={setSelectedMood} />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#FF0A3D" />
          <Text style={styles.loadingText}>Şarkılar yükleniyor...</Text>
        </View>
      ) : error ? (
        downloadedTracks.length > 0 ? (
          <View style={styles.container}>
            <View style={styles.offlineBanner}>
              <View style={{ flex: 1 }}>
                <View style={styles.offlineTitleRow}>
                  <Ionicons name="cloud-offline-outline" size={16} color="#22C55E" />
                  <Text style={styles.offlineBannerTitle}>Çevrimdışı Mod Aktif</Text>
                </View>
                <Text style={styles.offlineBannerSub}>
                  Sunucu kapalı; cihaza indirilen {downloadedTracks.length} parça çalınabilir.
                </Text>
              </View>
              <TouchableOpacity style={styles.reconnectButton} onPress={() => refetch()}>
                <Text style={styles.reconnectText}>Bağlan</Text>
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
        ) : (
          <View style={styles.centerContainer}>
            <Text style={styles.errorText}>Sunucuya bağlanılamadı</Text>
            <Text style={styles.errorSubText}>
              Lütfen sağ üstteki ayarlar simgesinden doğru IP adresini girdiğinizden emin olun.
              Bağlandıktan sonra şarkıları indirerek çevrimdışı dinleyebilirsiniz.
            </Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
              <Text style={styles.retryButtonText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        )
      ) : tracks.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>Henüz müzik eklenmemiş</Text>
          <Text style={styles.emptySubText}>
            Bilgisayarınızdaki müzikleri API veya import scripti ile ekleyebilirsiniz:{"\n"}
            python scripts/import_local_music.py ~/Müzikler
          </Text>
        </View>
      ) : (
        <FlatList
          data={tracks}
          keyExtractor={item => String(item.id)}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor="#FF0A3D"
              colors={["#FF0A3D"]}
            />
          }
          ListHeaderComponent={
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                {selectedMood ? `${selectedMood} Parçaları` : "Hızlı Seçimler"}
              </Text>
              {hasUndownloaded && (
                <TouchableOpacity
                  style={styles.downloadAllButton}
                  onPress={() => downloadTracksBatch(tracks)}
                >
                  <Ionicons name="arrow-down" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={styles.downloadAllText}>Tümünü İndir</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <SongRow
              track={item}
              serverUrl={serverUrl}
              onPress={() => playTrack(item, tracks)}
              onLikePress={() => toggleLike(item)}
              isCurrentlyPlaying={currentTrack?.id === item.id}
            />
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
  listContent: {
    paddingBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
  },
  downloadAllButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1F1F1F",
    borderWidth: 1,
    borderColor: "#333333",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  downloadAllText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#141A16",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.35)",
    gap: 10,
  },
  offlineTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  offlineBannerTitle: {
    color: "#22C55E",
    fontSize: 14,
    fontWeight: "700",
  },
  offlineBannerSub: {
    color: "#AAAAAA",
    fontSize: 12,
    marginTop: 2,
  },
  reconnectButton: {
    backgroundColor: "#262626",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  reconnectText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    color: "#888888",
    marginTop: 12,
    fontSize: 14,
  },
  errorText: {
    color: "#FF5252",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  errorSubText: {
    color: "#888888",
    fontSize: 13,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 18,
  },
  retryButton: {
    marginTop: 18,
    backgroundColor: "#FF0A3D",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  emptySubText: {
    color: "#888888",
    fontSize: 13,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 20,
  },
});
