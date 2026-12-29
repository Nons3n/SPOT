import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CoverImage } from "../../src/components/CoverImage";
import { SpotMap } from "../../src/components/map/SpotMap";
import { PhotoStrip } from "../../src/components/PhotoStrip";
import { Button, ErrorState, Loading, Message } from "../../src/components/ui";
import { useGallery } from "../../src/hooks/useGallery";
import { ApiError } from "../../src/services/api";
import { places } from "../../src/services/places";
import { useAuth } from "../../src/store/auth";
import type { Place } from "../../src/types";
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
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: bottom + 24 }}>
      <CoverImage place={data} size="image" iconSize={72} style={styles.cover} />
      <View style={styles.body}>
        <Text style={styles.name}>{data.name}</Text>
        <Text style={styles.categories}>
          {data.categories.map((category) => category.name).join(" · ")}
        </Text>
        <Text style={styles.description}>{data.description}</Text>
        <Gallery placeId={id} />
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

function Gallery({ placeId }: { placeId: number }) {
  const { signedIn } = useAuth();
  const { items, isError, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useGallery(placeId);
  const params = { id: placeId };
  return (
    <View style={styles.gallery}>
      <Text style={styles.subtitle}>Fotos</Text>
      {items.length ? (
        <PhotoStrip
          photos={items}
          onPress={(photo) =>
            router.push({ pathname: "/gallery/[id]", params: { ...params, photo } })
          }
          onEnd={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
        />
      ) : (
        <Text style={styles.empty}>
          {isError ? "No pudimos cargar las fotos." : "Sé la primera persona en subir una."}
        </Text>
      )}
      <Button
        title="Agregar una foto"
        variant="secondary"
        onPress={() =>
          signedIn
            ? router.push({ pathname: "/add-photo/[id]", params })
            : router.push("/login")
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { height: 280 },
  body: { padding: 20, gap: 14 },
  name: { fontSize: 28, fontWeight: "800", color: colors.text },
  categories: { fontSize: 15, fontWeight: "600", color: colors.accent },
  description: { fontSize: 17, lineHeight: 26, color: colors.text },
  gallery: { gap: 10, marginVertical: 6 },
  subtitle: { fontSize: 19, fontWeight: "700", color: colors.text },
  empty: { fontSize: 15, color: colors.muted },
  address: { flexDirection: "row", gap: 8, alignItems: "center" },
  addressText: { flex: 1, fontSize: 16, color: colors.text },
  map: { height: 200, borderRadius: radius.large, overflow: "hidden" },
});
