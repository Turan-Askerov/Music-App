import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  FlatList,
  Image,
  Platform,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  useWindowDimensions,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Header } from "../components/Header";
import { MoodChips } from "../components/MoodChips";
import { SongRow } from "../components/SongRow";
import { fetchHomeFeed } from "../services/api";
import { usePlayer } from "../context/PlayerContext";
import { Track } from "../types";

interface HomeScreenProps {
  onOpenSettings: () => void;
  onOpenSearch: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onOpenSettings, onOpenSearch }) => {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const { width: screenWidth } = useWindowDimensions();
  const {
    currentTrack,
    playTrack,
    toggleLike,
    serverUrl,
    getCoverUri,
    downloadedTracks,
    isTrackDownloaded,
    downloadTracksBatch,
  } = usePlayer();

  const { data: homeFeed, isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["home", selectedMood, serverUrl],
    queryFn: () => fetchHomeFeed(selectedMood),
    enabled: Boolean(serverUrl),
  });

  const speedDial = homeFeed?.speed_dial ?? [];
  const forgottenFavourites = homeFeed?.forgotten_favourites ?? [];
  const quickPicks = homeFeed?.quick_picks ?? [];
  const hasUndownloaded = Platform.OS !== "web" && quickPicks.some(t => !isTrackDownloaded(t.id));

  // 3 sütunlu Speed dial kart genişliği (Web'de 480px mobil çerçeveye göre hesaplanır)
  const effectiveWidth = Platform.OS === "web" ? Math.min(screenWidth, 480) : screenWidth;
  const speedDialCardSize = Math.floor((effectiveWidth - 32 - 16) / 3);

  const renderSpeedDialCard = (track: Track, index: number) => {
    const coverUri = getCoverUri(track);
    const isPlaying = currentTrack?.id === track.id;
    const isHighlighted = isPlaying || index === 0;

    return (
      <TouchableOpacity
        key={track.id}
        style={[
          styles.speedDialCard,
          { width: speedDialCardSize, height: speedDialCardSize },
          isHighlighted && styles.speedDialCardActive,
          isPlaying && styles.speedDialCardPlaying,
        ]}
        onPress={() => playTrack(track, speedDial)}
        activeOpacity={0.8}
      >
        {coverUri ? (
          <Image source={{ uri: coverUri }} style={styles.speedDialImage} />
        ) : (
          <View style={styles.speedDialPlaceholder}>
            <Ionicons name="musical-notes" size={26} color="#555555" />
          </View>
        )}

        {track.is_liked && (
          <View style={styles.pinBadge}>
            <Ionicons name="bookmark" size={12} color="#FFFFFF" />
          </View>
        )}

        <View style={styles.speedDialOverlay}>
          <Text style={styles.speedDialCardTitle} numberOfLines={1}>
            {track.title}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const topHeaderAndMoods = (
    <>
      <Header onOpenSettings={onOpenSettings} onOpenSearch={onOpenSearch} />
      <MoodChips selectedMood={selectedMood} onSelectMood={setSelectedMood} />
    </>
  );

  return (
    <View style={styles.container}>
      {isLoading ? (
        <>
          {topHeaderAndMoods}
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#FF0A3D" />
            <Text style={styles.loadingText}>Ana sayfa yükleniyor...</Text>
          </View>
        </>
      ) : error ? (
        downloadedTracks.length > 0 ? (
          <View style={styles.container}>
            {topHeaderAndMoods}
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
          <>
            {topHeaderAndMoods}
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
          </>
        )
      ) : quickPicks.length === 0 ? (
        <>
          {topHeaderAndMoods}
          <View style={styles.centerContainer}>
            <Text style={styles.emptyTitle}>
              {selectedMood ? `${selectedMood} için parça bulunamadı` : "Henüz müzik eklenmemiş"}
            </Text>
            <Text style={styles.emptySubText}>
              {selectedMood
                ? "Farklı bir ruh hali seçebilir veya Tümü filtresine dönebilirsiniz."
                : "Bilgisayarınızdaki müzikleri web arayüzünden veya import scripti ile ekleyebilirsiniz:\npython scripts/import_local_music.py ~/Müzikler"}
            </Text>
          </View>
        </>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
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
        >
          {topHeaderAndMoods}

          {/* Speed Dial Bölümü */}
          {speedDial.length > 0 && (
            <View style={styles.speedDialSection}>
              <View style={styles.speedDialHeader}>
                <View style={styles.speedDialUserRow}>
                  <View style={styles.miniAvatar}>
                    <Text style={styles.miniAvatarText}>TA</Text>
                  </View>
                  <View>
                    <Text style={styles.speedDialEyebrow}>TURAN ASKEROV</Text>
                    <Text style={styles.speedDialTitle}>Speed dial</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={22} color="#CCCCCC" />
              </View>

              <View style={styles.speedDialGrid}>
                {speedDial.map((track, index) => renderSpeedDialCard(track, index))}
              </View>

              <View style={styles.dotsRow}>
                <View style={[styles.dot, styles.dotActive]} />
                <View style={styles.dot} />
                <View style={styles.dot} />
              </View>
            </View>
          )}

          {/* Tekrar Dinle (Yatay Büyük Kartlar) */}
          {forgottenFavourites.length > 0 && (
            <View style={styles.horizontalSection}>
              <Text style={styles.sectionHeading}>Tekrar Dinle</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {forgottenFavourites.map(track => {
                  const coverUri = getCoverUri(track);
                  const downloaded = isTrackDownloaded(track.id);
                  return (
                    <TouchableOpacity
                      key={track.id}
                      style={styles.squareCard}
                      onPress={() => playTrack(track, forgottenFavourites)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.squareCoverWrap}>
                        {coverUri ? (
                          <Image source={{ uri: coverUri }} style={styles.squareCover} />
                        ) : (
                          <View style={styles.squarePlaceholder}>
                            <Ionicons name="musical-note" size={32} color="#555555" />
                          </View>
                        )}
                      </View>
                      <Text style={styles.squareTitle} numberOfLines={1}>
                        {track.title}
                      </Text>
                      <View style={styles.squareSubRow}>
                        {downloaded && (
                          <Ionicons
                            name="checkmark-circle"
                            size={13}
                            color="#22C55E"
                            style={{ marginRight: 4 }}
                          />
                        )}
                        <Text style={styles.squareSub} numberOfLines={1}>
                          Şarkı · {track.artist}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Hızlı Seçimler (Liste) */}
          <View style={styles.quickPicksSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeadingNoPad}>
                {selectedMood ? `${selectedMood} Parçaları` : "Hızlı Seçimler"}
              </Text>
              <View style={styles.sectionActions}>
                <TouchableOpacity
                  style={styles.playAllButton}
                  onPress={() => playTrack(quickPicks[0], quickPicks)}
                >
                  <Text style={styles.playAllText}>Tümünü Çal</Text>
                </TouchableOpacity>
                {hasUndownloaded && (
                  <TouchableOpacity
                    style={styles.downloadAllButton}
                    onPress={() => downloadTracksBatch(quickPicks)}
                  >
                    <Ionicons name="arrow-down" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.downloadAllText}>İndir</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {quickPicks.map(item => (
              <SongRow
                key={item.id}
                track={item}
                serverUrl={serverUrl}
                onPress={() => playTrack(item, quickPicks)}
                onLikePress={() => toggleLike(item)}
                isCurrentlyPlaying={currentTrack?.id === item.id}
              />
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  scrollContent: {
    paddingBottom: 24,
  },
  listContent: {
    paddingBottom: 20,
  },
  speedDialSection: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: "#0B1113",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  speedDialHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  speedDialUserRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  miniAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1E2629",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  miniAvatarText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  speedDialEyebrow: {
    color: "#9CA3AF",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.9,
  },
  speedDialTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  speedDialGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  speedDialCard: {
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#1A1A1A",
    position: "relative",
  },
  speedDialCardActive: {
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  speedDialCardPlaying: {
    borderWidth: 2,
    borderColor: "#FF0A3D",
  },
  speedDialImage: {
    width: "100%",
    height: "100%",
  },
  speedDialPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1E1E1E",
  },
  pinBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 10,
    padding: 3,
  },
  speedDialOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.68)",
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  speedDialCardTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  dotActive: {
    backgroundColor: "#FFFFFF",
  },
  horizontalSection: {
    marginTop: 22,
  },
  sectionHeading: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    paddingHorizontal: 16,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  sectionHeadingNoPad: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  horizontalList: {
    paddingHorizontal: 16,
    gap: 14,
  },
  squareCard: {
    width: 152,
  },
  squareCoverWrap: {
    width: 152,
    height: 152,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#1D1D1D",
  },
  squareCover: {
    width: "100%",
    height: "100%",
  },
  squarePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#202020",
  },
  squareTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 8,
  },
  squareSubRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  squareSub: {
    color: "#9CA3AF",
    fontSize: 12,
    flex: 1,
  },
  quickPicksSection: {
    marginTop: 24,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  playAllButton: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  playAllText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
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