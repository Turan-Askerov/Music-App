import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchTracks } from "../services/api";
import { usePlayer } from "../context/PlayerContext";

export const SamplesScreen: React.FC = () => {
  const { playTrack, serverUrl, downloadedTracks } = usePlayer();
  const { data: tracks = [] } = useQuery({
    queryKey: ["tracks", "samples", serverUrl],
    queryFn: () => fetchTracks(),
    enabled: Boolean(serverUrl),
  });

  const sourceTracks = tracks.length > 0 ? tracks : downloadedTracks;
  const randomTrack =
    sourceTracks.length > 0 ? sourceTracks[Math.floor(Math.random() * sourceTracks.length)] : null;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name="sparkles" size={48} color="#FF0A3D" />
        <Text style={styles.title}>Örnekler & Keşif</Text>
        <Text style={styles.description}>
          Kişisel arşivinizdeki parçalar arasında hızlıca gezin ve rastgele yeni şarkılar keşfedin.
        </Text>

        {randomTrack && (
          <TouchableOpacity
            style={styles.randomPlayButton}
            onPress={() => playTrack(randomTrack, sourceTracks)}
          >
            <Ionicons name="shuffle" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.randomPlayText}>Rastgele Çal: {randomTrack.title}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "#161616",
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#262626",
    width: "100%",
  },
  title: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 16,
  },
  description: {
    color: "#888888",
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 20,
  },
  randomPlayButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF0A3D",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 24,
  },
  randomPlayText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
