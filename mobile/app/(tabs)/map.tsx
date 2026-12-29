import { Ionicons } from "@react-native-vector-icons/ionicons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryChips } from "../../src/components/CategoryChips";
import { SpotMap, type SpotMapHandle } from "../../src/components/map/SpotMap";
import { PlaceCard } from "../../src/components/PlaceCard";
import { ErrorState, Loading } from "../../src/components/ui";
import { useCities } from "../../src/hooks/useCatalog";
import { useDebounced } from "../../src/hooks/useDebounced";
import { useUserLocation } from "../../src/hooks/useUserLocation";
import { places } from "../../src/services/places";
import { colors, radius } from "../../src/utils/theme";

const MAX_POINTS = 200;

export default function MapScreen() {
  const { top } = useSafeAreaInsets();
  const map = useRef<SpotMapHandle>(null);
  const cities = useCities();
  const [categories, setCategories] = useState<string[]>([]);
  const [bbox, setBbox] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { location, locating, locate } = useUserLocation();
  const area = useDebounced(bbox);

  const results = useQuery({
    queryKey: ["places", "map", { area, categories }],
    queryFn: () => places.list({ bbox: area, categories, pageSize: MAX_POINTS }),
    enabled: area !== "",
    placeholderData: keepPreviousData,
  });
  const visible = results.data?.results;
  const selected = visible?.find((place) => place.id === selectedId);
  const notice = results.isError
    ? results.error.message
    : results.data?.next
      ? "Hay más lugares. Acércate para verlos todos."
      : results.data?.count === 0
        ? "No hay lugares en esta zona."
        : null;

  async function goToMe() {
    const found = await locate();
    if (found) map.current?.goTo(found);
  }

  const start = cities.data?.[0]?.center;
  if (cities.isError && !start) {
    return <ErrorState message={cities.error.message} onRetry={cities.refetch} />;
  }
  if (!start) return <Loading />;

  return (
    <View style={styles.screen}>
      <SpotMap
        ref={map}
        initialCenter={start}
        places={visible}
        selectedId={selectedId}
        userLocation={location}
        onPlacePress={setSelectedId}
        onMove={(view) => setBbox(view.bbox)}
      />
      <View style={[styles.top, { top: top + 10 }]} pointerEvents="box-none">
        <CategoryChips selected={categories} onChange={setCategories} />
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      </View>
      <View style={styles.bottom} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ir a mi ubicación"
          onPress={goToMe}
          disabled={locating}
          style={styles.locate}
        >
          {locating ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Ionicons name="locate" size={24} color={colors.accent} />
          )}
        </Pressable>
        {selected ? <PlaceCard place={selected} compact /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { position: "absolute", left: 0, right: 0, gap: 8 },
  notice: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    overflow: "hidden",
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 14,
  },
  // Deja libre la atribución del mapa, que es obligatoria.
  bottom: { position: "absolute", left: 16, right: 16, bottom: 40, gap: 12 },
  locate: {
    alignSelf: "flex-end",
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
    backgroundColor: colors.surface,
    elevation: 4,
  },
});
