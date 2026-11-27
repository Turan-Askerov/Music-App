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
import { useQuery } from "@tanstack/react-query";
import { MoodChips } from "../components/MoodChips";
import { SongRow } from "../components/SongRow";
import { fetchTracks } from "../services/api";
import { usePlayer } from "../context/PlayerContext";
import { Track } from "../types";

export const HomeScreen: React.FC = () => {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const { currentTrack, playTrack, toggleLike, serverUrl } = usePlayer();

  const { data: tracks = [], isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["tracks", selectedMood, serverUrl],
    queryFn: () => fetchTracks({ mood: selectedMood || undefined }),
    enabled: Boolean(serverUrl),
  });

  return (
    <View style={styles.container}>
      <MoodChips selectedMood={selectedMood} onSelectMood={setSelectedMood} />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#FF0A3D" />
          <Text style={styles.loadingText}>Şarkılar yükleniyor...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Sunucuya bağlanılamadı</Text>
          <Text style={styles.errorSubText}>
            Lütfen sağ üstteki ayarlar simgesinden doğru IP adresini girdiğinizden emin olun.
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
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
            <Text style={styles.sectionTitle}>
              {selectedMood ? `${selectedMood} Parçaları` : "Hızlı Seçimler"}
            </Text>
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
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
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
