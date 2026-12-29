import type { PhotoStatus, ProposalStatus } from "../types";

export function formatDistance(meters: number) {
  return meters < 1000
    ? `${meters} m`
    : `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

export const STATUS_LABELS: Record<ProposalStatus, string> = {
  pending: "En revisión",
  changes_requested: "Necesita cambios",
  approved: "Publicado",
  rejected: "Rechazado",
};

export const PHOTO_STATUS_LABELS: Record<PhotoStatus, string> = {
  pending: "En revisión",
  approved: "Publicada",
  rejected: "Rechazada",
};
