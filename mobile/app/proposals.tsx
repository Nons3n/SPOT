import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
} from "react-native";

import { ErrorState, Loading, Message } from "../src/components/ui";
import { places } from "../src/services/places";
import { STATUS_LABELS } from "../src/utils/format";
import { colors, radius } from "../src/utils/theme";

export default function Proposals() {
  const results = useInfiniteQuery({
    queryKey: ["mine", "proposals"],
    queryFn: ({ pageParam }) => places.proposals(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  });

  if (results.isPending) return <Loading />;
  if (results.isError) {
    return <ErrorState message={results.error.message} onRetry={results.refetch} />;
  }
  return (
    <FlatList
      data={results.data.pages.flatMap((page) => page.results)}
      keyExtractor={(proposal) => String(proposal.id)}
      contentContainerStyle={styles.list}
      onEndReached={() => {
        if (results.hasNextPage && !results.isFetchingNextPage) results.fetchNextPage();
      }}
      refreshControl={
        <RefreshControl
          refreshing={results.isRefetching && !results.isFetchingNextPage}
          onRefresh={() => void results.refetch()}
          colors={[colors.accent]}
        />
      }
      ListEmptyComponent={
        <Message
          title="Aún no propones lugares"
          text="Los que agregues aparecerán aquí, con el estado de su revisión."
        />
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({ pathname: "/proposal/[id]", params: { id: item.id } })
          }
          style={styles.item}
        >
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.status}>{STATUS_LABELS[item.status]}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, padding: 16, gap: 12 },
  item: {
    padding: 16,
    gap: 4,
    borderRadius: radius.large,
    backgroundColor: colors.surface,
  },
  name: { fontSize: 17, fontWeight: "700", color: colors.text },
  status: { fontSize: 14, color: colors.accent, fontWeight: "600" },
});
