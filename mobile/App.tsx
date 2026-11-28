import React, { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { PlayerProvider, usePlayer } from "./src/context/PlayerContext";
import { Header } from "./src/components/Header";
import { BottomNav } from "./src/components/BottomNav";
import { MiniPlayer } from "./src/components/MiniPlayer";
import { FullPlayer } from "./src/components/FullPlayer";
import { ServerSettingsModal } from "./src/components/ServerSettingsModal";
import { HomeScreen } from "./src/screens/HomeScreen";
import { SearchScreen } from "./src/screens/SearchScreen";
import { LibraryScreen } from "./src/screens/LibraryScreen";
import { SamplesScreen } from "./src/screens/SamplesScreen";
import { MainTab } from "./src/types";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 0,
      refetchOnWindowFocus: false,
    },
  },
});

function MainApp() {
  const [activeTab, setActiveTab] = useState<MainTab>("home");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { refreshServerUrl } = usePlayer();
  const client = useQueryClient();

  const handleServerSaved = async () => {
    await refreshServerUrl();
    await client.invalidateQueries();
  };

  return (
    <View style={styles.outerShell}>
      <SafeAreaView style={[styles.safeArea, Platform.OS === "web" && styles.webFrame]}>
      <StatusBar style="light" />

      {/* Üst Bar (Ana Sayfa'da scroll ile birlikte kayar, diğer sekmelerde sabit kalır) */}
      {activeTab !== "home" && (
        <Header
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenSearch={() => setActiveTab("search")}
        />
      )}

      {/* Aktif Ekran */}
      <View style={styles.screenContainer}>
        {activeTab === "home" && (
          <HomeScreen
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenSearch={() => setActiveTab("search")}
          />
        )}
        {activeTab === "samples" && <SamplesScreen />}
        {activeTab === "search" && <SearchScreen />}
        {activeTab === "library" && <LibraryScreen />}
      </View>

      {/* Mini Oynatıcı */}
      <MiniPlayer />

      {/* Alt Sekme Çubuğu */}
      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      {/* Tam Ekran Oynatıcı Modalı */}
      <FullPlayer />

      {/* Sunucu ve Veritabanı Ayar Modalı */}
      <ServerSettingsModal
        visible={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaved={handleServerSaved}
      />
      </SafeAreaView>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <PlayerProvider>
          <MainApp />
        </PlayerProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    backgroundColor: "#0A0A0A",
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#000000",
  },
  webFrame: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#1A1A1A",
  },
  screenContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
});
