import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Alert,
  Animated,
  PanResponder,
  Platform,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { VideoView, useVideoPlayer } from "expo-video";
import { usePlayer } from "../context/PlayerContext";
import { getFullMediaUrl } from "../services/api";

const { width, height: screenHeight } = Dimensions.get("window");
const COVER_SIZE = (Platform.OS === "web" ? Math.min(width, 480) : width) - 44;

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
  const [isDisliked, setIsDisliked] = useState(false);
  const isSlidingRef = useRef(false);
  const translateY = useRef(new Animated.Value(0)).current;
  const closeFullPlayerRef = useRef(closeFullPlayer);
  closeFullPlayerRef.current = closeFullPlayer;

  useEffect(() => {
    if (isFullPlayerOpen) {
      translateY.setValue(screenHeight);
      Animated.timing(translateY, {
        toValue: 0,
        duration: 240,
        useNativeDriver: Platform.OS !== "web",
      }).start();
    }
  }, [isFullPlayerOpen, translateY]);

  const handleCloseAnimated = () => {
    Animated.timing(translateY, {
      toValue: screenHeight,
      duration: 180,
      useNativeDriver: Platform.OS !== "web",
    }).start(() => {
      closeFullPlayerRef.current();
    });
  };

  const backdropOpacity = translateY.interpolate({
    inputRange: [0, screenHeight],
    outputRange: [0.55, 0],
    extrapolate: "clamp",
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isSlidingRef.current,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        !isSlidingRef.current &&
        gestureState.dy > 8 &&
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.2,
      onMoveShouldSetPanResponderCapture: (_, gestureState) =>
        !isSlidingRef.current &&
        gestureState.dy > 8 &&
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        } else {
          translateY.setValue(0);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 80 || gestureState.vy > 0.45) {
          Animated.timing(translateY, {
            toValue: screenHeight,
            duration: 180,
            useNativeDriver: Platform.OS !== "web",
          }).start(() => {
            closeFullPlayerRef.current();
          });
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: Platform.OS !== "web",
            tension: 80,
            friction: 12,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: Platform.OS !== "web",
          tension: 80,
          friction: 12,
        }).start();
      },
    })
  ).current;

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
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleCloseAnimated}
    >
      <SafeAreaProvider>
        <View style={styles.modalBackdrop}>
          <Animated.View
            pointerEvents="none"
            style={[styles.dimOverlay, { opacity: backdropOpacity }]}
          />
          <Animated.View
            collapsable={false}
            style={[
              styles.animatedSheet,
              Platform.OS === "web" && styles.webSheet,
              { transform: [{ translateY }] },
            ]}
          >
            {/* Albüm kapağından yumuşak ambiyans arka plan */}
            {coverUrl && (
              <Image
                source={{ uri: coverUrl }}
                blurRadius={70}
                style={styles.ambientBgImage}
                pointerEvents="none"
              />
            )}
            <View style={styles.ambientScrim} pointerEvents="none" />

            <SafeAreaView style={styles.container}>
              <View
                collapsable={false}
                style={styles.gestureRoot}
                {...panResponder.panHandlers}
              >
        {/* Üst Başlık: Kapat, Şarkı/Video İkon Geçişi, Cast ve Menü */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleCloseAnimated} style={styles.topIconButton}>
            <Ionicons name="chevron-down" size={26} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.modeToggleContainer}>
            <TouchableOpacity
              style={[styles.modePill, mode === "audio" && styles.activeModePill]}
              onPress={() => setMode("audio")}
            >
              <Ionicons
                name="headset"
                size={19}
                color={mode === "audio" ? "#FFFFFF" : "rgba(255,255,255,0.65)"}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modePill, mode === "video" && styles.activeModePill]}
              onPress={() => setMode("video")}
            >
              <MaterialCommunityIcons
                name="play-box-outline"
                size={19}
                color={mode === "video" ? "#FFFFFF" : "rgba(255,255,255,0.65)"}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.topRightActions}>
            <TouchableOpacity style={styles.topIconButton}>
              <MaterialIcons name="cast" size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.topIconButton}>
              <Ionicons name="ellipsis-vertical" size={21} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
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
            <View style={styles.coverWrapper} pointerEvents="none">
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

        {/* Parça Başlığı (> ikonu ile) ve Sanatçı */}
        <TouchableOpacity activeOpacity={0.8} style={styles.metaContainer}>
          <View style={styles.titleRow}>
            <Text style={styles.trackTitle} numberOfLines={1}>
              {currentTrack.title}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={22}
              color="rgba(255,255,255,0.72)"
              style={{ marginLeft: 6 }}
            />
          </View>
          <Text style={styles.trackArtist} numberOfLines={1}>
            {currentTrack.artist}
          </Text>
        </TouchableOpacity>

        {/* Yatay Kaydırılabilir Aksiyon Hapları (Beğen/Beğenme, Şarkı Sözü, Yorumlar, İndir, Kaydet, Paylaş) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.actionPillsScroll}
          contentContainerStyle={styles.actionPillsRow}
        >
          <View style={styles.actionPillGroup}>
            <TouchableOpacity
              style={styles.pillHalfButton}
              onPress={() => {
                setIsDisliked(false);
                toggleLike(currentTrack);
              }}
            >
              <Ionicons
                name={currentTrack.is_liked ? "thumbs-up" : "thumbs-up-outline"}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.actionPillText}>
                {currentTrack.is_liked ? "Beğenildi" : "Beğen"}
              </Text>
            </TouchableOpacity>
            <View style={styles.pillDivider} />
            <TouchableOpacity
              style={styles.pillHalfButton}
              onPress={() => setIsDisliked(prev => !prev)}
            >
              <Ionicons
                name={isDisliked ? "thumbs-down" : "thumbs-down-outline"}
                size={18}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.actionPill}>
            <MaterialIcons name="format-quote" size={19} color="#FFFFFF" />
            <Text style={styles.actionPillText}>Şarkı Sözü</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionPill}>
            <MaterialCommunityIcons name="comment-text-outline" size={18} color="#FFFFFF" />
            <Text style={styles.actionPillText}>Yorumlar</Text>
          </TouchableOpacity>

          {Platform.OS !== "web" && (
            <TouchableOpacity style={styles.actionPill} onPress={handleDownloadPress}>
              {isDownloading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons
                  name={downloaded ? "checkmark-circle" : "arrow-down-circle-outline"}
                  size={18}
                  color={downloaded ? "#22C55E" : "#FFFFFF"}
                />
              )}
              <Text style={styles.actionPillText}>{downloaded ? "İndirildi" : "İndir"}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.actionPill}>
            <MaterialIcons name="playlist-add" size={20} color="#FFFFFF" />
            <Text style={styles.actionPillText}>Kaydet</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionPill}>
            <Ionicons name="arrow-redo-outline" size={19} color="#FFFFFF" />
            <Text style={styles.actionPillText}>Paylaş</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* İlerleme Çubuğu (Seek Bar) */}
        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration > 0 ? duration : 100}
            value={currentPos}
            minimumTrackTintColor="#FFFFFF"
            maximumTrackTintColor="rgba(255,255,255,0.22)"
            thumbTintColor="#FFFFFF"
            onSlidingStart={() => {
              isSlidingRef.current = true;
            }}
            onValueChange={val => {
              isSlidingRef.current = true;
              setIsSliding(true);
              setSliderValue(val);
            }}
            onSlidingComplete={async val => {
              isSlidingRef.current = false;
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
              size={26}
              color={isShuffle ? "#FFFFFF" : "rgba(255,255,255,0.75)"}
            />
            {isShuffle && <View style={styles.activeDot} />}
          </TouchableOpacity>

          <TouchableOpacity onPress={skipPrevious} style={styles.mainControlButton}>
            <Ionicons name="play-skip-back" size={32} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity onPress={togglePlay} style={styles.playPauseCircle}>
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={34}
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
              size={26}
              color={isRepeat ? "#FFFFFF" : "rgba(255,255,255,0.75)"}
            />
            {isRepeat && <View style={styles.activeDot} />}
          </TouchableOpacity>
        </View>

        {/* Alt Sıra Tutamağı ve Mix Başlığı */}
        <TouchableOpacity activeOpacity={0.75} style={styles.bottomQueueBar}>
          <View style={styles.bottomHandle} />
          <Text style={styles.bottomMixLabel} numberOfLines={1}>
            {currentTrack.title} mix
          </Text>
        </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: "transparent",
  },
  dimOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#000000",
  },
  animatedSheet: {
    flex: 1,
    backgroundColor: "#14120C",
    overflow: "hidden",
  },
  ambientBgImage: {
    ...StyleSheet.absoluteFill,
    opacity: 0.45,
    transform: [{ scale: 1.25 }],
  },
  ambientScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(14, 12, 8, 0.72)",
  },
  webSheet: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    userSelect: "none",
    touchAction: "pan-x",
  } as any,
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  gestureRoot: {
    flex: 1,
    justifyContent: "space-between",
    paddingBottom: 14,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  topRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  topIconButton: {
    padding: 8,
  },
  modeToggleContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.42)",
    borderRadius: 22,
    padding: 3,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  modePill: {
    width: 44,
    height: 32,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  activeModePill: {
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  mediaContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    marginBottom: 8,
  },
  coverWrapper: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#1A1A1A",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.55,
    shadowRadius: 16,
    elevation: 10,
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
    paddingHorizontal: 22,
    marginTop: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  trackTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  trackArtist: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 15,
    marginTop: 3,
  },
  actionPillsScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 14,
  },
  actionPillsRow: {
    paddingHorizontal: 22,
    gap: 8,
    alignItems: "center",
  },
  actionPillGroup: {
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.11)",
    paddingHorizontal: 4,
  },
  pillHalfButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    height: "100%",
  },
  pillDivider: {
    width: 1,
    height: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  actionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.11)",
    paddingHorizontal: 15,
  },
  actionPillText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  sliderContainer: {
    paddingHorizontal: 14,
    marginTop: 10,
  },
  slider: {
    width: "100%",
    height: 32,
  },
  timeLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    marginTop: -2,
  },
  timeText: {
    color: "rgba(255,255,255,0.62)",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  controlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    marginTop: 6,
    marginBottom: 8,
  },
  sideControlButton: {
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    marginTop: 3,
  },
  mainControlButton: {
    padding: 8,
  },
  playPauseCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomQueueBar: {
    alignItems: "center",
    paddingTop: 6,
    paddingHorizontal: 24,
  },
  bottomHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.28)",
    marginBottom: 12,
  },
  bottomMixLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontWeight: "600",
  },
});
