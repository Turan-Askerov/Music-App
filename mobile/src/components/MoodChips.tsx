import React from "react";
import { ScrollView, TouchableOpacity, Text, StyleSheet } from "react-native";

const MOODS = ["Sad", "Relax", "Energise", "Sleep", "Commute", "Feel good", "Workout"];

interface MoodChipsProps {
  selectedMood: string | null;
  onSelectMood: (mood: string | null) => void;
}

export const MoodChips: React.FC<MoodChipsProps> = ({ selectedMood, onSelectMood }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scrollView}
      contentContainerStyle={styles.container}
    >
      <TouchableOpacity
        style={[styles.chip, !selectedMood && styles.activeChip]}
        onPress={() => onSelectMood(null)}
      >
        <Text style={[styles.chipText, !selectedMood && styles.activeChipText]}>Tümü</Text>
      </TouchableOpacity>

      {MOODS.map(mood => {
        const isActive = selectedMood?.toLowerCase() === mood.toLowerCase();
        return (
          <TouchableOpacity
            key={mood}
            style={[styles.chip, isActive && styles.activeChip]}
            onPress={() => onSelectMood(isActive ? null : mood)}
          >
            <Text style={[styles.chipText, isActive && styles.activeChipText]}>{mood}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flexGrow: 0,
    flexShrink: 0,
  },
  container: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    alignItems: "center",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#1F1F1F",
    borderWidth: 1,
    borderColor: "#2E2E2E",
  },
  activeChip: {
    backgroundColor: "#FFFFFF",
    borderColor: "#FFFFFF",
  },
  chipText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  activeChipText: {
    color: "#000000",
    fontWeight: "700",
  },
});
