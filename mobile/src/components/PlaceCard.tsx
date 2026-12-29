import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Place } from "../types";
import { formatDistance } from "../utils/format";
import { colors, radius } from "../utils/theme";
import { CoverImage } from "./CoverImage";

type Props = { place: Place; compact?: boolean };

export function PlaceCard({ place, compact = false }: Props) {
  const details = [
    place.categories.map((category) => category.name).join(" · "),
    place.distance_m === null ? "" : `a ${formatDistance(place.distance_m)}`,
  ].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: "/place/[id]", params: { id: place.id } })
      }
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        pressed && { opacity: 0.8 },
      ]}
    >
      <CoverImage
        place={place}
        size="thumbnail"
        iconSize={compact ? 32 : 44}
        style={compact ? styles.compactCover : styles.cover}
      />
      <View style={[styles.body, compact && styles.compactBody]}>
        <Text style={styles.name} numberOfLines={2}>
          {place.name}
        </Text>
        <Text style={styles.details}>{details.join(", ")}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.large,
    backgroundColor: colors.surface,
    overflow: "hidden",
    elevation: 2,
  },
  cover: { height: 190 },
  compactCard: { flexDirection: "row" },
  compactCover: { width: 88, minHeight: 88 },
  compactBody: { flex: 1, justifyContent: "center" },
  body: { padding: 16, gap: 4 },
  name: { fontSize: 18, fontWeight: "700", color: colors.text },
  details: { fontSize: 14, color: colors.muted },
});
