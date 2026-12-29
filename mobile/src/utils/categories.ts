import type { ComponentProps } from "react";
import type { Ionicons } from "@react-native-vector-icons/ionicons";

type Look = { icon: ComponentProps<typeof Ionicons>["name"]; color: string };

const LOOKS: Record<string, Look> = {
  "spot-fotografico": { icon: "camera", color: "#7A4FB5" },
  cafeteria: { icon: "cafe", color: "#9A5B2E" },
  exposicion: { icon: "color-palette", color: "#1F7A8C" },
  museo: { icon: "business", color: "#3C5A99" },
};

/** Las categorías se administran en el backend; una nueva usa el aspecto general. */
export function categoryLook(slug?: string): Look {
  return LOOKS[slug ?? ""] ?? { icon: "location", color: "#C8452B" };
}
