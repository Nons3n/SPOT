import * as Location from "expo-location";
import { useState } from "react";
import { Alert } from "react-native";

import type { Coordinates } from "../types";

/** Pide la ubicación solo cuando la persona toca el botón que la necesita. */
export function useUserLocation() {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);

  async function locate() {
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Sin acceso a tu ubicación",
          "Puedes seguir explorando sin compartirla. Para usarla, actívala en los ajustes del teléfono.",
        );
        return null;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const found = { lat: coords.latitude, lng: coords.longitude };
      setLocation(found);
      return found;
    } catch {
      Alert.alert("No encontramos tu ubicación", "Revisa que el GPS esté activado.");
      return null;
    } finally {
      setLocating(false);
    }
  }

  return { location, locating, locate, clear: () => setLocation(null) };
}
