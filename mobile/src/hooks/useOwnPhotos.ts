import { useInfiniteQuery } from "@tanstack/react-query";

import { photos } from "../services/photos";

/** Fotos propias, todas o solo las de un lugar. */
export function useOwnPhotos(placeId?: number) {
  const query = useInfiniteQuery({
    queryKey: ["mine", "photos", placeId ?? "all"],
    queryFn: ({ pageParam }) => photos.mine(pageParam, placeId),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  });
  return { ...query, items: query.data?.pages.flatMap((page) => page.results) ?? [] };
}
