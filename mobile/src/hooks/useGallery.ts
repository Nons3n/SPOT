import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useMemo } from "react";

import { photos } from "../services/photos";
import { useAuth } from "../store/auth";
import type { Page, Photo } from "../types";

type Pages = InfiniteData<Page<Photo>, number>;

/** Con sesión, la galería incluye datos personales: por eso va bajo "mine". */
function useGalleryKey(placeId: number) {
  const { signedIn } = useAuth();
  return [signedIn ? "mine" : "public", "gallery", placeId];
}

export function useGallery(placeId: number) {
  const query = useInfiniteQuery({
    queryKey: useGalleryKey(placeId),
    queryFn: ({ pageParam }) => photos.gallery(placeId, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  });
  const items = useMemo(() => {
    // Si cambian los likes entre dos páginas, una foto puede venir repetida.
    const all = query.data?.pages.flatMap((page) => page.results) ?? [];
    return [...new Map(all.map((photo) => [photo.id, photo])).values()];
  }, [query.data]);
  return { ...query, items };
}

/** Cambia el like al instante y lo corrige si el servidor no lo acepta. */
export function useLike(placeId: number) {
  const queryClient = useQueryClient();
  const queryKey = useGalleryKey(placeId);

  function update(id: number, change: (photo: Photo) => Partial<Photo>) {
    queryClient.setQueryData<Pages>(
      queryKey,
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            results: page.results.map((photo) =>
              photo.id === id ? { ...photo, ...change(photo) } : photo,
            ),
          })),
        },
    );
  }

  return useMutation({
    mutationFn: ({ id, liked }: { id: number; liked: boolean }) =>
      photos.like(id, liked),
    onMutate: async ({ id, liked }) => {
      await queryClient.cancelQueries({ queryKey });
      update(id, (photo) => ({ liked, likes: photo.likes + (liked ? 1 : -1) }));
    },
    onSuccess: (result, { id }) => update(id, () => result),
    onError: (_error, { id, liked }) =>
      update(id, (photo) => ({
        liked: !liked,
        likes: photo.likes + (liked ? -1 : 1),
      })),
  });
}
