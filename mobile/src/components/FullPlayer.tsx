import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import { Ionicons } from "@expo/vector-icons";
import { VideoView, useVideoPlayer } from "expo-video";
import { usePlayer } from "../context/PlayerContext";
import { getFullMediaUrl } from "../services/api";

const { width } = Dimensions.get("window");
const COVER_SIZE = width - 48;

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export const FullPlayer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isShuffle,
    isRepeat,
    mode,
    isFullPlayerOpen,
    serverUrl,
    togglePlay,
    seekTo,
    skipNext,
    skipPrevious,
    toggleShuffle,
    toggleRepeat,
    setMode,
    closeFullPlayer,
    toggleLike,
    getCoverUri,
    isTrackDownloaded,
    downloadProgress,
    downloadTrack,
    deleteDownloadedTrack,
  } = usePlayer();

  const [isSliding, setIsSliding] = useState(false);
  const [sliderValue, setSliderValue] = useState(0);

  // Video oynatıcı (eğer video/klip varsa)
  const videoSource = currentTrack?.has_video && currentTrack.video_url
    ? getFullMediaUrl(serverUrl, currentTrack.video_url)
    : null;

  const videoPlayer = useVideoPlayer(videoSource, player => {
    player.loop = true;
  });

  if (!currentTrack) return null;

  const coverUrl = getCoverUri(currentTrack);
  const downloaded = isTrackDownloaded(currentTrack.id);
  const isDownloading = downloadProgress[currentTrack.id] !== undefined;
  const currentPos = isSliding ? sliderValue : currentTime;

  const handleDownloadPress = () => {
    if (isDownloading) return;
    if (downloaded) {
      Alert.alert(
        "Çevrimdışı Parçayı Sil",
        `"${currentTrack.title}" cihaz hafızasından kaldırılsın mı?`,
        [
          { text: "İptal", style: "cancel" },
          {
            text: "Sil",
            style: "destructive",
            onPress: () => {
              deleteDownloadedTrack(currentTrack.id);
            },
          },
        ]
      );
      return;
    }
    downloadTrack(currentTrack);
  };

  return (
    <Modal
      visible={isFullPlayerOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={closeFullPlayer}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.container}>
        {/* Üst Başlık ve Klip/Şarkı Geçiş Butonları */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={closeFullPlayer} style={styles.topIconButton}>
            <Ionicons name="chevron-down" size={28} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Şarkı / Video Geçiş Hapları */}
          <View style={styles.modeToggleContainer}>
            <TouchableOpacity
              style={[styles.modePill, mode === "audio" && styles.activeModePill]}
              onPress={() => setMode("audio")}
            >
              <Text style={[styles.modePillText, mode === "audio" && styles.activeModePillText]}>
                Şarkı
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modePill, mode === "video" && styles.activeModePill]}
              onPress={() => setMode("video")}
            >
              <Text style={[styles.modePillText, mode === "video" && styles.activeModePillText]}>
                Video
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.topIconButton}>
            <Ionicons name="ellipsis-vertical" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Medya Alanı (Kapak veya Video) */}
        <View style={styles.mediaContainer}>
          {mode === "video" ? (
            currentTrack.has_video && videoPlayer ? (
              <View style={styles.videoWrapper}>
                <VideoView
                  player={videoPlayer}
                  style={styles.videoPlayer}
                  contentFit="contain"
                />
              </View>
            ) : (
              <View style={styles.noVideoPlaceholder}>
                <Ionicons name="videocam-off-outline" size={48} color="#666666" />
                <Text style={styles.noVideoText}>Bu parça için video klip bulunmuyor</Text>
                <TouchableOpacity
                  style={styles.switchToAudioButton}
                  onPress={() => setMode("audio")}
                >
                  <Text style={styles.switchToAudioText}>Şarkı Moduna Dön</Text>
                </TouchableOpacity>
              </View>
            )
          ) : (
            <View style={styles.coverWrapper}>
              {coverUrl ? (
                <Image source={{ uri: coverUrl }} style={styles.coverImage} />
              ) : (
                <View style={styles.placeholderCover}>
                  <Ionicons name="musical-notes" size={72} color="#555555" />
                </View>
              )}
            </View>
          )}
        </View>

        {/* Parça Bilgileri ve Beğen Butonu */}
        <View style={styles.metaContainer}>
          <View style={styles.titleArtistWrapper}>
            <Text style={styles.trackTitle} numberOfLines={1}>
              {currentTrack.title}
            </Text>
            <Text style={styles.trackArtist} numberOfLines={1}>
              {currentTrack.artist} {currentTrack.album ? `· ${currentTrack.album}` : ""}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleDownloadPress}
            style={styles.likeButton}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#FF0A3D" />
            ) : (
              <Ionicons
                name={downloaded ? "checkmark-circle" : "arrow-down-circle-outline"}
                size={26}
                color={downloaded ? "#22C55E" : "#FFFFFF"}
              />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => toggleLike(currentTrack)}
            style={styles.likeButton}
          >
            <Ionicons
              name={currentTrack.is_liked ? "heart" : "heart-outline"}
              size={26}
              color={currentTrack.is_liked ? "#FF0A3D" : "#FFFFFF"}
            />
          </TouchableOpacity>
        </View>

        {/* İlerleme Çubuğu (Seek Bar) */}
        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration > 0 ? duration : 100}
            value={currentPos}
            minimumTrackTintColor="#FF0A3D"
            maximumTrackTintColor="#444444"
            thumbTintColor="#FFFFFF"
            onValueChange={val => {
              setIsSliding(true);
              setSliderValue(val);
            }}
            onSlidingComplete={async val => {
              setIsSliding(false);
              await seekTo(val);
            }}
          />
          <View style={styles.timeLabelsRow}>
            <Text style={styles.timeText}>{formatTime(currentPos)}</Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>
        </View>

        {/* Ana Kontroller (Shuffle, Prev, Play/Pause, Next, Repeat) */}
        <View style={styles.controlsContainer}>
          <TouchableOpacity onPress={toggleShuffle} style={styles.sideControlButton}>
            <Ionicons
              name="shuffle"
              size={24}
              color={isShuffle ? "#FF0A3D" : "#888888"}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={skipPrevious} style={styles.mainControlButton}>
            <Ionicons name="play-skip-back" size={32} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity onPress={togglePlay} style={styles.playPauseCircle}>
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={36}
              color="#000000"
              style={!isPlaying ? { marginLeft: 3 } : undefined}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={skipNext} style={styles.mainControlButton}>
            <Ionicons name="play-skip-forward" size={32} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity onPress={toggleRepeat} style={styles.sideControlButton}>
            <Ionicons
              name="repeat"
              size={24}
              color={isRepeat ? "#FF0A3D" : "#888888"}
            />
          </TouchableOpacity>
        </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "space-between",
    paddingBottom: 24,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  topIconButton: {
    padding: 8,
  },
  modeToggleContainer: {
    flexDirection: "row",
    backgroundColor: "#1A1A1A",
    borderRadius: 20,
    padding: 3,
  },
  modePill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  activeModePill: {
    backgroundColor: "#333333",
  },
  modePillText: {
    color: "#888888",
    fontSize: 13,
    fontWeight: "700",
  },
  activeModePillText: {
    color: "#FFFFFF",
  },
  mediaContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 16,
  },
  coverWrapper: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#1A1A1A",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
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
  videoWrapper: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#000000",
  },
  videoPlayer: {
    width: "100%",
    height: "100%",
  },
  noVideoPlaceholder: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 8,
    backgroundColor: "#151515",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  noVideoText: {
    color: "#888888",
    fontSize: 14,
    textAlign: "center",
    marginTop: 12,
  },
  switchToAudioButton: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#262626",
    borderRadius: 16,
  },
  switchToAudioText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  metaContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
  },
  titleArtistWrapper: {
    flex: 1,
    marginRight: 16,
  },
  trackTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  trackArtist: {
    color: "#AAAAAA",
    fontSize: 15,
    marginTop: 4,
  },
  likeButton: {
    padding: 8,
  },
  sliderContainer: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  slider: {
    width: "100%",
    height: 36,
  },
  timeLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  timeText: {
    color: "#777777",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  controlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    marginVertical: 12,
  },
  sideControlButton: {
    padding: 8,
  },
  mainControlButton: {
    padding: 8,
  },
  playPauseCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
});
