import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchTracks } from "../services/api";
import { SongRow } from "../components/SongRow";
import { usePlayer } from "../context/PlayerContext";

export const SearchScreen: React.FC = () => {
  const [query, setQuery] = useState("");
  const { currentTrack, playTrack, toggleLike, serverUrl, downloadedTracks } = usePlayer();

  const { data: searchResults = [], isLoading, isError } = useQuery({
    queryKey: ["search", query, serverUrl],
    queryFn: () => fetchTracks({ q: query }),
    enabled: Boolean(serverUrl) && query.trim().length > 0,
  });

  const qLower = query.trim().toLowerCase();
  const offlineResults = qLower
    ? downloadedTracks.filter(t =>
        `${t.title} ${t.artist} ${t.album || ""}`.toLowerCase().includes(qLower)
      )
    : [];
  const displayedResults = isError ? offlineResults : searchResults;

  return (
    <View style={styles.container}>
      <View style={styles.searchBarWrapper}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#888888" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Şarkı, sanatçı veya albüm ara..."
            placeholderTextColor="#666666"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color="#888888" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color="#FF0A3D" />
        </View>
      ) : query.trim().length > 0 && displayedResults.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.noResultText}>"{query}" ile eşleşen parça bulunamadı</Text>
        </View>
      ) : (
        <FlatList
          data={displayedResults}
          keyExtractor={item => String(item.id)}
          renderItem={({ item }) => (
            <SongRow
              track={item}
              serverUrl={serverUrl}
              onPress={() => playTrack(item, displayedResults)}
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
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#202020",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#333333",
  },
  input: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  noResultText: {
    color: "#888888",
    fontSize: 14,
    textAlign: "center",
  },
  listContent: {
    paddingBottom: 20,
  },
});
