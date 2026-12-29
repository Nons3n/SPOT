import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useCategories } from "../hooks/useCatalog";
import { ApiError } from "../services/api";
import type { ProposalInput } from "../types";
import { colors, radius } from "../utils/theme";
import { toggle } from "./CategoryChips";
import { FormScreen } from "./FormScreen";
import { LocationPicker } from "./LocationPicker";
import { Button, Chip, ErrorText, Field } from "./ui";

type Draft = Omit<ProposalInput, "location"> & {
  location: ProposalInput["location"] | null;
};

const EMPTY: Draft = {
  name: "",
  description: "",
  address: "",
  location: null,
  categories: [],
};

type Props = {
  initial?: ProposalInput;
  submitLabel: string;
  onSubmit: (input: ProposalInput) => Promise<void>;
};

export function ProposalForm({ initial, submitLabel, onSubmit }: Props) {
  const { data: categories = [] } = useCategories();
  const [draft, setDraft] = useState<Draft>(initial ?? EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [picking, setPicking] = useState(false);

  function change(values: Partial<Draft>) {
    setDraft({ ...draft, ...values });
    setErrors({});
  }

  async function submit() {
    const { location } = draft;
    const missing: Record<string, string> = {};
    if (!draft.name.trim()) missing.name = "Escribe el nombre del lugar.";
    if (!draft.description.trim()) missing.description = "Cuenta qué tiene de especial.";
    if (!location) missing.location = "Marca dónde está.";
    if (!draft.categories.length) missing.categories = "Elige al menos una categoría.";
    if (!location || Object.keys(missing).length) return setErrors(missing);

    setSending(true);
    try {
      await onSubmit({ ...draft, location });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      const known = Object.keys(EMPTY).some((field) => error.fields[field]);
      setErrors(known ? error.fields : { form: error.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <FormScreen>
      <Field
        label="Nombre"
        value={draft.name}
        onChangeText={(name) => change({ name })}
        placeholder="Nombre o apodo del lugar"
        maxLength={120}
        error={errors.name}
      />
      <Field
        label="Descripción"
        value={draft.description}
        onChangeText={(description) => change({ description })}
        placeholder="¿Por qué vale la pena ir?"
        multiline
        maxLength={1000}
        style={styles.multiline}
        error={errors.description}
      />
      <View style={styles.group}>
        <Text style={styles.label}>Categorías</Text>
        <View style={styles.chips}>
          {categories.map(({ name, slug }) => (
            <Chip
              key={slug}
              label={name}
              selected={draft.categories.includes(slug)}
              onPress={() => change({ categories: toggle(draft.categories, slug) })}
            />
          ))}
        </View>
        {errors.categories ? <ErrorText>{errors.categories}</ErrorText> : null}
      </View>
      <View style={styles.group}>
        <Text style={styles.label}>Ubicación</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setPicking(true)}
          style={styles.location}
        >
          <Ionicons
            name={draft.location ? "checkmark-circle" : "map"}
            size={22}
            color={colors.accent}
          />
          <Text style={styles.locationText}>
            {draft.location
              ? "Ubicación marcada. Toca para cambiarla."
              : "Marcar en el mapa"}
          </Text>
        </Pressable>
        {errors.location ? <ErrorText>{errors.location}</ErrorText> : null}
      </View>
      <Field
        label="Dirección (opcional)"
        value={draft.address}
        onChangeText={(address) => change({ address })}
        placeholder="Calle, número o referencia"
        maxLength={200}
        error={errors.address}
      />
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      <Button title={submitLabel} onPress={submit} loading={sending} />
      {picking ? (
        <LocationPicker
          initial={draft.location}
          onCancel={() => setPicking(false)}
          onConfirm={(location) => {
            change({ location });
            setPicking(false);
          }}
        />
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  multiline: { minHeight: 110, textAlignVertical: "top" },
  group: { gap: 8 },
  label: { fontSize: 15, fontWeight: "600", color: colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  location: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 14,
    borderRadius: radius.small,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  locationText: { flex: 1, fontSize: 16, color: colors.text },
});
