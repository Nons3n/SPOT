import { Ionicons } from "@react-native-vector-icons/ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Place } from "../types";
import { categoryLook } from "../utils/categories";
import { formatDistance } from "../utils/format";
import { colors, radius } from "../utils/theme";

type Props = { place: Place; compact?: boolean };

export function PlaceCard({ place, compact = false }: Props) {
  const look = categoryLook(place.categories[0]?.slug);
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
      {/* Ocupará este espacio la foto del lugar, cuando exista esa etapa. */}
      <View
        style={[
          styles.cover,
          compact && styles.compactCover,
          { backgroundColor: look.color },
        ]}
      >
        <Ionicons name={look.icon} size={compact ? 32 : 44} color="#fff" />
      </View>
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
  cover: { height: 150, alignItems: "center", justifyContent: "center" },
  compactCard: { flexDirection: "row" },
  compactCover: { width: 88, height: "auto", minHeight: 88 },
  compactBody: { flex: 1, justifyContent: "center" },
  body: { padding: 16, gap: 4 },
  name: { fontSize: 18, fontWeight: "700", color: colors.text },
  details: { fontSize: 14, color: colors.muted },
});
