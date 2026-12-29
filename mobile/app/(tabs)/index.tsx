import { Ionicons } from "@react-native-vector-icons/ionicons";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryChips } from "../../src/components/CategoryChips";
import { PlaceCard } from "../../src/components/PlaceCard";
import { ErrorState, Loading, Message } from "../../src/components/ui";
import { useDebounced } from "../../src/hooks/useDebounced";
import { useUserLocation } from "../../src/hooks/useUserLocation";
import { places } from "../../src/services/places";
import { colors, radius } from "../../src/utils/theme";

export default function Explore() {
  const { top } = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const { location: near, locating, locate, clear } = useUserLocation();
  const search = useDebounced(text.trim());

  const results = useInfiniteQuery({
    queryKey: ["places", "list", { search, categories, near }],
    queryFn: ({ pageParam }) =>
      places.list({ search, categories, near, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  const items = results.data?.pages.flatMap((page) => page.results) ?? [];
  const filtering = Boolean(search || categories.length);

  return (
    <View style={[styles.screen, { paddingTop: top + 12 }]}>
      <Text style={styles.title}>Descubre tu ciudad</Text>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Ionicons name="search" size={20} color={colors.muted} />
          <TextInput
            accessibilityLabel="Buscar lugares"
            value={text}
            onChangeText={setText}
            placeholder="Buscar lugares"
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            maxLength={100}
            style={styles.searchInput}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ordenar por cercanía"
          accessibilityState={{ selected: near !== null, busy: locating }}
          onPress={() => (near ? clear() : locate())}
          disabled={locating}
          style={[styles.near, near && { backgroundColor: colors.accent }]}
        >
          {locating ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Ionicons name="navigate" size={20} color={near ? "#fff" : colors.accent} />
          )}
        </Pressable>
      </View>
      <CategoryChips selected={categories} onChange={setCategories} />
      {results.isPending ? (
        <Loading />
      ) : results.isError && !items.length ? (
        <ErrorState message={results.error.message} onRetry={results.refetch} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(place) => String(place.id)}
          renderItem={({ item }) => <PlaceCard place={item} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          onEndReached={() => {
            if (results.hasNextPage && !results.isFetchingNextPage) {
              results.fetchNextPage();
            }
          }}
          refreshControl={
            <RefreshControl
              refreshing={results.isRefetching && !results.isFetchingNextPage}
              onRefresh={() => void results.refetch()}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            filtering ? (
              <Message
                title="Sin resultados"
                text="Prueba con otra búsqueda o quita algún filtro."
              />
            ) : (
              <Message
                title="Todavía no hay lugares"
                text="Agrega el primero desde la pestaña Agregar."
              />
            )
          }
          ListFooterComponent={
            results.isFetchingNextPage ? (
              <ActivityIndicator color={colors.accent} />
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 14, backgroundColor: colors.background },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.text,
    paddingHorizontal: 16,
  },
  searchRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16 },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, minHeight: 48, fontSize: 16, color: colors.text },
  near: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 25,
    backgroundColor: colors.accentSoft,
  },
  list: { flexGrow: 1, gap: 16, padding: 16, paddingTop: 2 },
});
