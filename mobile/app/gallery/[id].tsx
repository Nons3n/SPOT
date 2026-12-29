import { Ionicons } from "@react-native-vector-icons/ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState, Loading, Message } from "../../src/components/ui";
import { useGallery, useLike } from "../../src/hooks/useGallery";
import { mediaUrl } from "../../src/services/api";
import { useAuth } from "../../src/store/auth";
import type { Photo } from "../../src/types";

export default function Gallery() {
  const params = useLocalSearchParams<{ id: string; photo?: string }>();
  const { width } = useWindowDimensions();
  const gallery = useGallery(Number(params.id));
  const like = useLike(Number(params.id));
  const { signedIn } = useAuth();
  const [height, setHeight] = useState(0);

  if (gallery.isPending) return <Loading />;
  if (gallery.isError && !gallery.items.length) {
    return <ErrorState message={gallery.error.message} onRetry={gallery.refetch} />;
  }
  if (!gallery.items.length) return <Message title="Todavía no hay fotos" />;

  const start = gallery.items.findIndex((photo) => photo.id === Number(params.photo));

  function toggleLike(photo: Photo) {
    if (!signedIn) return router.push("/login");
    like.mutate(
      { id: photo.id, liked: !photo.liked },
      { onError: (error) => Alert.alert("No se guardó tu like", error.message) },
    );
  }

  return (
    <FlatList
      horizontal
      pagingEnabled
      data={gallery.items}
      keyExtractor={(photo) => String(photo.id)}
      showsHorizontalScrollIndicator={false}
      initialScrollIndex={Math.max(start, 0)}
      getItemLayout={(_data, index) => ({
        length: width,
        offset: width * index,
        index,
      })}
      onEndReached={() => {
        if (gallery.hasNextPage && !gallery.isFetchingNextPage) gallery.fetchNextPage();
      }}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      style={styles.screen}
      renderItem={({ item }) => (
        <PhotoPage
          photo={item}
          size={{ width, height }}
          onLike={() => toggleLike(item)}
          onReport={() =>
            signedIn
              ? router.push({ pathname: "/report/[id]", params: { id: item.id } })
              : router.push("/login")
          }
        />
      )}
    />
  );
}

type PageProps = {
  photo: Photo;
  size: { width: number; height: number };
  onLike: () => void;
  onReport: () => void;
};

function PhotoPage({ photo, size, onLike, onReport }: PageProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={size}>
      <Image
        source={{ uri: mediaUrl(photo.image) }}
        accessibilityLabel={`Foto de ${photo.author || "la comunidad"}`}
        resizeMode="contain"
        style={styles.image}
      />
      <View style={[styles.bar, { paddingBottom: bottom + 12 }]}>
        <Text style={styles.author} numberOfLines={1}>
          {photo.mine ? "Tu foto" : photo.author || "Comunidad SPOT"}
        </Text>
        {photo.mine ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reportar foto"
            onPress={onReport}
            style={styles.action}
          >
            <Ionicons name="flag-outline" size={24} color="#fff" />
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Me gusta, ${photo.likes}`}
          accessibilityState={{ selected: photo.liked }}
          onPress={onLike}
          style={styles.action}
        >
          <Ionicons
            name={photo.liked ? "heart" : "heart-outline"}
            size={28}
            color={photo.liked ? "#FF6B57" : "#fff"}
          />
          <Text style={styles.likes}>{photo.likes}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#111" },
  image: { flex: 1 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  author: { flex: 1, fontSize: 16, color: "#fff" },
  action: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minWidth: 48,
    minHeight: 48,
  },
  likes: { fontSize: 16, fontWeight: "600", color: "#fff" },
});
