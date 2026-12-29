import type { OwnPhoto, Page, Photo, ReportReason } from "../types";
import { request } from "./api";

const UPLOAD_TIMEOUT_MS = 90_000;

export const photos = {
  gallery: (placeId: number, page: number) =>
    request<Page<Photo>>(`places/${placeId}/photos/?page=${page}`),
  upload: (placeId: number, file: Blob) => {
    const body = new FormData();
    body.append("image", file);
    return request<OwnPhoto>(`places/${placeId}/photos/`, {
      method: "POST",
      body,
      timeout: UPLOAD_TIMEOUT_MS,
    });
  },
  like: (id: number, liked: boolean) =>
    request<{ likes: number; liked: boolean }>(`photos/${id}/like/`, {
      method: liked ? "PUT" : "DELETE",
    }),
  report: (id: number, reason: ReportReason, details: string) =>
    request<void>(`photos/${id}/report/`, {
      method: "POST",
      body: { reason, details },
    }),
  mine: (page: number, placeId?: number) =>
    request<Page<OwnPhoto>>(
      `me/photos/?page=${page}${placeId ? `&place=${placeId}` : ""}`,
    ),
  remove: (id: number) => request<void>(`me/photos/${id}/`, { method: "DELETE" }),
};
