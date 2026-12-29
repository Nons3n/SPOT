import { FlatList, Image, Pressable, StyleSheet, Text } from "react-native";

import { mediaUrl } from "../services/api";
import { colors, radius } from "../utils/theme";

type Item = { id: number; thumbnail: string; caption?: string };

type Props = { photos: Item[]; onPress?: (id: number) => void; onEnd?: () => void };

/** Fila de miniaturas que se desliza hacia el lado. */
export function PhotoStrip({ photos, onPress, onEnd }: Props) {
  if (!photos.length) return null;
  return (
    <FlatList
      horizontal
      data={photos}
      keyExtractor={(photo) => String(photo.id)}
      showsHorizontalScrollIndicator={false}
      onEndReached={onEnd}
      contentContainerStyle={styles.row}
      renderItem={({ item, index }) => (
        <Pressable
          accessibilityRole={onPress ? "button" : "image"}
          accessibilityLabel={`Foto ${index + 1}${item.caption ? `, ${item.caption}` : ""}`}
          disabled={!onPress}
          onPress={() => onPress?.(item.id)}
          style={styles.item}
        >
          <Image source={{ uri: mediaUrl(item.thumbnail) }} style={styles.image} />
          {item.caption ? <Text style={styles.caption}>{item.caption}</Text> : null}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { gap: 10 },
  item: { gap: 4 },
  image: {
    width: 130,
    height: 130,
    borderRadius: radius.small,
    backgroundColor: colors.border,
  },
  caption: { fontSize: 13, color: colors.muted },
});
