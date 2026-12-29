import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { mediaUrl } from "../services/api";
import type { Place } from "../types";
import { categoryLook } from "../utils/categories";

type Props = {
  place: Place;
  size: "image" | "thumbnail";
  iconSize: number;
  style: StyleProp<ViewStyle>;
};

/** Portada del lugar. Sin fotos, usa el color y el ícono de su categoría. */
export function CoverImage({ place, size, iconSize, style }: Props) {
  const look = categoryLook(place.categories[0]?.slug);
  return (
    <View style={[styles.cover, { backgroundColor: look.color }, style]}>
      <Ionicons name={look.icon} size={iconSize} color="#fff" />
      {place.cover ? (
        <Image
          source={{ uri: mediaUrl(place.cover[size]) }}
          accessibilityIgnoresInvertColors
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
