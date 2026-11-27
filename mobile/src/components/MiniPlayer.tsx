import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePlayer } from "../context/PlayerContext";
import { getFullMediaUrl } from "../services/api";

export const MiniPlayer: React.FC = () => {
  const { currentTrack, isPlaying, togglePlay, skipNext, openFullPlayer, serverUrl, currentTime, duration } = usePlayer();

  if (!currentTrack) return null;

  const coverUrl = getFullMediaUrl(serverUrl, currentTrack.cover_url);
  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={0.9}
      onPress={openFullPlayer}
    >
      {/* İnce ilerleme çubuğu */}
      <View style={styles.progressBarBackground}>
        <View style={[styles.progressBarFill, { width: `${progressRatio * 100}%` }]} />
      </View>

      <View style={styles.contentRow}>
        <View style={styles.coverWrapper}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.coverImage} />
          ) : (
            <View style={styles.placeholderCover}>
              <Ionicons name="musical-note" size={16} color="#777777" />
            </View>
          )}
        </View>

        <View style={styles.textWrapper}>
          <Text style={styles.title} numberOfLines={1}>
            {currentTrack.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {currentTrack.artist}
          </Text>
        </View>

        <View style={styles.controlsRow}>
          <TouchableOpacity onPress={togglePlay} style={styles.controlButton}>
            <Ionicons name={isPlaying ? "pause" : "play"} size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={skipNext} style={styles.controlButton}>
            <Ionicons name="play-skip-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#212121",
    borderTopWidth: 1,
    borderTopColor: "#333333",
    position: "relative",
  },
  progressBarBackground: {
    height: 2,
    backgroundColor: "rgba(255,255,255,0.15)",
    width: "100%",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#FF0A3D",
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  coverWrapper: {
    width: 40,
    height: 40,
    borderRadius: 4,
    overflow: "hidden",
    backgroundColor: "#111111",
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  placeholderCover: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  textWrapper: {
    flex: 1,
    marginLeft: 10,
    justifyContent: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 12,
    marginTop: 1,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  controlButton: {
    padding: 8,
  },
});
