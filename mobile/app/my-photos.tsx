import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, Image, RefreshControl, StyleSheet, Text, View } from "react-native";

import { Button, ErrorState, Loading, Message } from "../src/components/ui";
import { useOwnPhotos } from "../src/hooks/useOwnPhotos";
import { mediaUrl } from "../src/services/api";
import { photos } from "../src/services/photos";
import type { OwnPhoto } from "../src/types";
import { PHOTO_STATUS_LABELS } from "../src/utils/format";
import { colors, radius } from "../src/utils/theme";

export default function MyPhotos() {
  const own = useOwnPhotos();

  if (own.isPending) return <Loading />;
  if (own.isError && !own.items.length) {
    return <ErrorState message={own.error.message} onRetry={own.refetch} />;
  }
  return (
    <FlatList
      data={own.items}
      keyExtractor={(photo) => String(photo.id)}
      contentContainerStyle={styles.list}
      onEndReached={() => {
        if (own.hasNextPage && !own.isFetchingNextPage) own.fetchNextPage();
      }}
      refreshControl={
        <RefreshControl
          refreshing={own.isRefetching && !own.isFetchingNextPage}
          onRefresh={() => void own.refetch()}
          colors={[colors.accent]}
        />
      }
      ListEmptyComponent={
        <Message
          title="Aún no subes fotos"
          text="Abre un lugar y toca Agregar una foto."
        />
      }
      renderItem={({ item }) => <Row photo={item} />}
    />
  );
}

function Row({ photo }: { photo: OwnPhoto }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const reason = photo.status === "rejected" ? photo.reviews[0]?.reason : "";

  async function remove() {
    setRemoving(true);
    setError("");
    try {
      await photos.remove(photo.id);
      // La foto pudo ser la portada de su lugar.
      queryClient.invalidateQueries({ queryKey: ["mine"] });
      queryClient.invalidateQueries({ queryKey: ["places"] });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "No se pudo borrar.");
      setRemoving(false);
    }
  }

  return (
    <View style={styles.item}>
      <Image source={{ uri: mediaUrl(photo.thumbnail) }} style={styles.image} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {photo.place.name}
        </Text>
        <Text style={styles.status}>{PHOTO_STATUS_LABELS[photo.status]}</Text>
        {reason ? <Text style={styles.reason}>Motivo: {reason}</Text> : null}
        {error ? <Text style={styles.reason}>{error}</Text> : null}
        <View style={styles.actions}>
          <Button
            title={confirming ? "Sí, borrar" : "Borrar"}
            variant="link"
            loading={removing}
            onPress={confirming ? remove : () => setConfirming(true)}
          />
          {confirming && !removing ? (
            <Button title="No" variant="link" onPress={() => setConfirming(false)} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, padding: 16, gap: 12 },
  item: {
    flexDirection: "row",
    borderRadius: radius.large,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
  image: { width: 120, minHeight: 120, backgroundColor: colors.border },
  body: { flex: 1, padding: 14, paddingBottom: 0, gap: 2 },
  name: { fontSize: 17, fontWeight: "700", color: colors.text },
  status: { fontSize: 14, fontWeight: "600", color: colors.accent },
  reason: { fontSize: 14, color: colors.text },
  actions: { flexDirection: "row", marginLeft: -20 },
});
