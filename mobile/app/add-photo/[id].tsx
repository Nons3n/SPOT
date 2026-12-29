import { useQueryClient } from "@tanstack/react-query";
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerResult,
} from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Image, StyleSheet, Text } from "react-native";

import { FormScreen } from "../../src/components/FormScreen";
import { Button, ErrorText, Message } from "../../src/components/ui";
import { ApiError } from "../../src/services/api";
import { preparePhoto } from "../../src/services/photoFile";
import { photos } from "../../src/services/photos";
import { colors, radius } from "../../src/utils/theme";

export default function AddPhoto() {
  const placeId = Number(useLocalSearchParams<{ id: string }>().id);
  const queryClient = useQueryClient();
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  function use(result: ImagePickerResult) {
    if (result.canceled) return;
    setUri(result.assets[0].uri);
    setError("");
  }

  async function takePhoto() {
    const { granted } = await requestCameraPermissionsAsync();
    if (!granted) {
      Alert.alert(
        "Sin acceso a la cámara",
        "Puedes activarlo en los ajustes del teléfono o elegir una foto de tu galería.",
      );
      return;
    }
    use(await launchCameraAsync({ mediaTypes: ["images"] }));
  }

  async function send(photo: string) {
    setSending(true);
    setError("");
    try {
      const file = await preparePhoto(photo).catch(() => {
        throw new ApiError("No pudimos leer esa foto. Prueba con otra.", 0);
      });
      await photos.upload(placeId, file);
      queryClient.invalidateQueries({ queryKey: ["mine", "photos"] });
      setSent(true);
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem;
      setError(problem.message);
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <Message
        title="Foto enviada"
        text="Aparecerá en la galería cuando un moderador la apruebe."
      >
        <Button title="Listo" onPress={() => router.back()} />
        <Button
          title="Enviar otra"
          variant="link"
          onPress={() => {
            setUri(null);
            setSent(false);
          }}
        />
      </Message>
    );
  }
  return (
    <FormScreen>
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityLabel="Foto elegida"
          resizeMode="contain"
          style={styles.preview}
        />
      ) : null}
      <Text style={styles.text}>
        Sube solo fotos tuyas. Antes de guardarla, SPOT borra los datos ocultos de la
        foto, como la ubicación donde la tomaste.
      </Text>
      {error ? <ErrorText>{error}</ErrorText> : null}
      {uri ? (
        <Button title="Enviar a revisión" loading={sending} onPress={() => send(uri)} />
      ) : null}
      <Button
        title={uri ? "Elegir otra" : "Elegir de la galería"}
        variant={uri ? "secondary" : "primary"}
        disabled={sending}
        onPress={async () => use(await launchImageLibraryAsync({ mediaTypes: ["images"] }))}
      />
      <Button
        title="Tomar una foto"
        variant="secondary"
        disabled={sending}
        onPress={takePhoto}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  preview: { height: 340, borderRadius: radius.large, backgroundColor: colors.border },
  text: { fontSize: 15, lineHeight: 22, color: colors.muted },
});
