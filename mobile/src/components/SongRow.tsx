import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Track } from "../types";
import { getFullMediaUrl } from "../services/api";

interface SongRowProps {
  track: Track;
  serverUrl: string;
  onPress: () => void;
  onLikePress: () => void;
  isCurrentlyPlaying?: boolean;
}

export const SongRow: React.FC<SongRowProps> = ({
  track,
  serverUrl,
  onPress,
  onLikePress,
  isCurrentlyPlaying,
}) => {
  const coverUrl = getFullMediaUrl(serverUrl, track.cover_url);

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.coverWrapper}>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={styles.coverImage} />
        ) : (
          <View style={styles.placeholderCover}>
            <Ionicons name="musical-note" size={20} color="#777777" />
          </View>
        )}
        {isCurrentlyPlaying && (
          <View style={styles.playingOverlay}>
            <Ionicons name="volume-high" size={16} color="#FF0A3D" />
          </View>
        )}
      </View>

      <View style={styles.infoWrapper}>
        <Text
          style={[styles.title, isCurrentlyPlaying && styles.playingTitle]}
          numberOfLines={1}
        >
          {track.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {track.artist} {track.year ? `· ${track.year}` : ""} {track.has_video ? "🎬" : ""}
        </Text>
      </View>

      <TouchableOpacity onPress={onLikePress} style={styles.actionButton}>
        <Ionicons
          name={track.is_liked ? "heart" : "heart-outline"}
          size={20}
          color={track.is_liked ? "#FF0A3D" : "#777777"}
        />
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionButton}>
        <Ionicons name="ellipsis-vertical" size={18} color="#888888" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  coverWrapper: {
    width: 48,
    height: 48,
    borderRadius: 4,
    overflow: "hidden",
    backgroundColor: "#202020",
    position: "relative",
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  placeholderCover: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#222222",
  },
  playingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  infoWrapper: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  playingTitle: {
    color: "#FF0A3D",
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 13,
    marginTop: 2,
  },
  actionButton: {
    padding: 8,
  },
});
