import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SpotMap } from "../../src/components/map/SpotMap";
import { Button, ErrorState, Loading, Message } from "../../src/components/ui";
import { ApiError } from "../../src/services/api";
import { places } from "../../src/services/places";
import type { Place } from "../../src/types";
import { categoryLook } from "../../src/utils/categories";
import { colors, radius } from "../../src/utils/theme";

function openDirections({ location, name }: Place) {
  const point = `${location.lat},${location.lng}`;
  Linking.openURL(`geo:${point}?q=${point}(${encodeURIComponent(name)})`).catch(() =>
    Alert.alert("No hay una app de mapas", "Instala una para ver cómo llegar."),
  );
}

export default function PlaceDetail() {
  const { bottom } = useSafeAreaInsets();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const place = useQuery({
    queryKey: ["places", "detail", id],
    queryFn: () => places.get(id),
  });

  if (place.isPending) return <Loading />;
  if (place.isError) {
    return place.error instanceof ApiError && place.error.status === 404 ? (
      <Message title="Este lugar ya no está disponible" />
    ) : (
      <ErrorState message={place.error.message} onRetry={place.refetch} />
    );
  }

  const { data } = place;
  const look = categoryLook(data.categories[0]?.slug);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: bottom + 24 }}>
      <View style={[styles.cover, { backgroundColor: look.color }]}>
        <Ionicons name={look.icon} size={72} color="#fff" />
      </View>
      <View style={styles.body}>
        <Text style={styles.name}>{data.name}</Text>
        <Text style={styles.categories}>
          {data.categories.map((category) => category.name).join(" · ")}
        </Text>
        <Text style={styles.description}>{data.description}</Text>
        {data.address ? (
          <View style={styles.address}>
            <Ionicons name="location" size={20} color={colors.accent} />
            <Text style={styles.addressText}>{data.address}</Text>
          </View>
        ) : null}
        <View style={styles.map} pointerEvents="none">
          <SpotMap
            initialCenter={data.location}
            initialZoom={15}
            places={[data]}
          />
        </View>
        <Button title="Cómo llegar" onPress={() => openDirections(data)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  cover: { height: 220, alignItems: "center", justifyContent: "center" },
  body: { padding: 20, gap: 14 },
  name: { fontSize: 28, fontWeight: "800", color: colors.text },
  categories: { fontSize: 15, fontWeight: "600", color: colors.accent },
  description: { fontSize: 17, lineHeight: 26, color: colors.text },
  address: { flexDirection: "row", gap: 8, alignItems: "center" },
  addressText: { flex: 1, fontSize: 16, color: colors.text },
  map: { height: 200, borderRadius: radius.large, overflow: "hidden" },
});
