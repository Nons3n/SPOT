import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCities } from "../hooks/useCatalog";
import { useUserLocation } from "../hooks/useUserLocation";
import type { Coordinates } from "../types";
import { colors } from "../utils/theme";
import { SpotMap, type SpotMapHandle } from "./map/SpotMap";
import { Button, ErrorState, Loading } from "./ui";

type Props = {
  initial: Coordinates | null;
  onConfirm: (location: Coordinates) => void;
  onCancel: () => void;
};

/** El punto elegido es siempre el centro del mapa, bajo el marcador fijo. */
export function LocationPicker({ initial, onConfirm, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  const cities = useCities();
  const map = useRef<SpotMapHandle>(null);
  const [center, setCenter] = useState<Coordinates | null>(initial);
  const { location, locating, locate } = useUserLocation();
  const start = initial ?? cities.data?.[0]?.center;

  async function goToMe() {
    const found = await locate();
    if (found) map.current?.goTo(found, 17);
  }

  return (
    <Modal animationType="slide" onRequestClose={onCancel}>
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={styles.title}>Mueve el mapa hasta el lugar</Text>
        <Text style={styles.text}>El marcador señala el punto exacto.</Text>
      </View>
      <View style={styles.map}>
        {start ? (
          <>
            <SpotMap
              ref={map}
              initialCenter={start}
              initialZoom={initial ? 17 : 12}
              userLocation={location}
              onMove={(view) => setCenter(view.center)}
            />
            <View pointerEvents="none" style={styles.pin}>
              <Ionicons name="location" size={48} color={colors.accent} />
            </View>
          </>
        ) : cities.isError ? (
          <ErrorState message={cities.error.message} onRetry={cities.refetch} />
        ) : (
          <Loading />
        )}
      </View>
      <View style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
        <Button
          title="Usar mi ubicación"
          variant="secondary"
          onPress={goToMe}
          loading={locating}
          disabled={!start}
        />
        <Button
          title="Confirmar este punto"
          onPress={() => center && onConfirm(center)}
          disabled={!center}
        />
        <Button title="Cancelar" variant="link" onPress={onCancel} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, gap: 2, backgroundColor: colors.background },
  title: { fontSize: 18, fontWeight: "700", color: colors.text },
  text: { fontSize: 14, color: colors.muted },
  map: { flex: 1 },
  pin: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    // La punta del ícono, y no su centro, debe quedar en el punto.
    paddingBottom: 42,
  },
  actions: { padding: 16, gap: 10, backgroundColor: colors.background },
});
