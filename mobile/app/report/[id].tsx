import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { FormScreen } from "../../src/components/FormScreen";
import { Button, Chip, ErrorText, Field, Message } from "../../src/components/ui";
import { useForm } from "../../src/hooks/useForm";
import { photos } from "../../src/services/photos";
import type { ReportReason } from "../../src/types";
import { colors } from "../../src/utils/theme";

const REASONS: [ReportReason, string][] = [
  ["inappropriate", "Contenido inapropiado"],
  ["privacy", "Muestra a alguien sin su permiso"],
  ["copyright", "Usa una foto ajena"],
  ["wrong_place", "No corresponde al lugar"],
  ["other", "Otro motivo"],
];

export default function ReportPhoto() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { errors, sending, submit } = useForm();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <Message title="Gracias por avisar" text="Un moderador revisará la foto.">
        <Button title="Volver" onPress={() => router.back()} />
      </Message>
    );
  }
  return (
    <FormScreen>
      <Text style={styles.text}>¿Qué problema tiene la foto?</Text>
      <View style={styles.reasons}>
        {REASONS.map(([value, label]) => (
          <Chip
            key={value}
            label={label}
            selected={reason === value}
            onPress={() => setReason(value)}
          />
        ))}
      </View>
      <Field
        label="Detalles (opcional)"
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={500}
        error={errors.details}
      />
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      <Button
        title="Enviar reporte"
        loading={sending}
        disabled={!reason}
        onPress={() =>
          submit(["details"], async () => {
            await photos.report(id, reason!, details.trim());
            setSent(true);
          })
        }
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 17, fontWeight: "600", color: colors.text },
  reasons: { alignItems: "flex-start", gap: 8 },
});
