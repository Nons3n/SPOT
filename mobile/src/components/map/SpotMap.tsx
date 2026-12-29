import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { StyleSheet, View } from "react-native";

import type { Coordinates, Place } from "../../types";
import { categoryLook } from "../../utils/categories";
import { ErrorState } from "../ui";
import { MapFrame, type MapFrameHandle } from "./MapFrame";
import { mapHtml, safeJson } from "./mapHtml";

export type SpotMapHandle = { goTo: (point: Coordinates, zoom?: number) => void };

type Props = {
  ref?: Ref<SpotMapHandle>;
  initialCenter: Coordinates;
  initialZoom?: number;
  places?: Place[];
  selectedId?: number | null;
  userLocation?: Coordinates | null;
  onPlacePress?: (id: number | null) => void;
  onMove?: (view: { center: Coordinates; bbox: string }) => void;
};

const NO_PLACES: Place[] = [];

export function SpotMap({
  ref,
  initialCenter,
  initialZoom = 12,
  places = NO_PLACES,
  selectedId = null,
  userLocation = null,
  onPlacePress,
  onMove,
}: Props) {
  const frame = useRef<MapFrameHandle>(null);
  // La página se crea una vez; después solo recibe cambios.
  const [html] = useState(() => mapHtml(initialCenter, initialZoom));
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const ready = status === "ready";

  const call = useCallback((method: string, ...args: unknown[]) => {
    frame.current?.run(
      `window.spotMap&&window.spotMap.${method}(${args.map((a) => safeJson(a ?? null)).join(",")})`,
    );
  }, []);

  useImperativeHandle(ref, () => ({
    goTo: (point, zoom) => call("go", point, zoom),
  }));

  useEffect(() => {
    if (!ready) return;
    call(
      "places",
      places.map((place) => ({
        id: place.id,
        ...place.location,
        color: categoryLook(place.categories[0]?.slug).color,
        selected: place.id === selectedId,
      })),
    );
  }, [ready, places, selectedId, call]);

  useEffect(() => {
    if (ready) call("me", userLocation);
  }, [ready, userLocation, call]);

  function receive(data: string) {
    const message = JSON.parse(data);
    if (message.type === "ready") setStatus("ready");
    if (message.type === "error") setStatus("error");
    if (message.type === "press") onPlacePress?.(message.id);
    if (message.type === "move") {
      onMove?.({ center: message.center, bbox: message.bbox.join(",") });
    }
  }

  if (status === "error") {
    return (
      <ErrorState
        message="No pudimos cargar el mapa. Revisa tu conexión."
        onRetry={() => {
          setAttempt(attempt + 1);
          setStatus("loading");
        }}
      />
    );
  }
  return (
    <View style={styles.container}>
      <MapFrame
        key={attempt}
        ref={frame}
        html={html}
        onMessage={receive}
        onError={() => setStatus("error")}
      />
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 } });
