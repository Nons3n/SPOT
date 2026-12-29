import { useImperativeHandle, useRef, type Ref } from "react";
import { WebView } from "react-native-webview";

export type MapFrameHandle = { run: (script: string) => void };

type Props = {
  ref: Ref<MapFrameHandle>;
  html: string;
  onMessage: (data: string) => void;
  onError: () => void;
};

/** Página del mapa dentro de la app. */
export function MapFrame({ ref, html, onMessage, onError }: Props) {
  const webView = useRef<WebView<object>>(null);
  useImperativeHandle(ref, () => ({
    run: (script) => webView.current?.injectJavaScript(`${script};true;`),
  }));

  return (
    <WebView<object>
      ref={webView}
      source={{ html, baseUrl: "https://spot.localhost" }}
      originWhitelist={["https://*"]}
      // Los enlaces de la atribución no deben reemplazar el mapa.
      onShouldStartLoadWithRequest={({ url }) =>
        url.startsWith("https://spot.localhost") || url.startsWith("about:")
      }
      onMessage={(event) => onMessage(event.nativeEvent.data)}
      onError={onError}
      onRenderProcessGone={onError}
      overScrollMode="never"
      style={{ flex: 1 }}
    />
  );
}
