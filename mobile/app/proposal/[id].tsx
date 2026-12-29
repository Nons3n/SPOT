import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PhotoStrip } from "../../src/components/PhotoStrip";
import { PlaceCard } from "../../src/components/PlaceCard";
import { ProposalForm } from "../../src/components/ProposalForm";
import { Button, ErrorState, Loading } from "../../src/components/ui";
import { useOwnPhotos } from "../../src/hooks/useOwnPhotos";
import { places } from "../../src/services/places";
import type { ProposalStatus } from "../../src/types";
import { PHOTO_STATUS_LABELS, STATUS_LABELS } from "../../src/utils/format";
import { colors, radius } from "../../src/utils/theme";

const EXPLANATIONS: Record<ProposalStatus, string> = {
  pending: "Un moderador lo revisará antes de que aparezca para todos.",
  changes_requested: "Corrige lo que se indica y vuelve a enviarlo.",
  approved: "Ya aparece en Explorar y en el mapa.",
  rejected: "Este lugar no se publicará.",
};

export default function ProposalDetail() {
  const { bottom } = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [editing, setEditing] = useState(false);
  const { items: photos } = useOwnPhotos(id);
  const proposal = useQuery({
    queryKey: ["mine", "proposal", id],
    queryFn: () => places.proposal(id),
  });

  if (proposal.isPending) return <Loading />;
  if (proposal.isError) {
    return <ErrorState message={proposal.error.message} onRetry={proposal.refetch} />;
  }

  const { data } = proposal;
  if (editing) {
    const { name, description, address, location, categories } = data;
    return (
      <ProposalForm
        initial={{ name, description, address, location, categories }}
        submitLabel="Volver a enviar"
        onSubmit={async (input) => {
          const updated = await places.updateProposal(id, input);
          queryClient.setQueryData(["mine", "proposal", id], updated);
          queryClient.invalidateQueries({ queryKey: ["mine", "proposals"] });
          setEditing(false);
        }}
      />
    );
  }

  const canEdit = data.status === "pending" || data.status === "changes_requested";
  const reason = data.status === "pending" ? "" : data.reviews[0]?.reason;
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      <Text style={styles.name}>{data.name}</Text>
      <View style={styles.status}>
        <Text style={styles.statusTitle}>{STATUS_LABELS[data.status]}</Text>
        <Text style={styles.text}>{EXPLANATIONS[data.status]}</Text>
        {reason ? <Text style={styles.text}>Motivo: {reason}</Text> : null}
      </View>
      <Text style={styles.text}>{data.description}</Text>
      <PhotoStrip
        photos={photos.map((photo) => ({
          ...photo,
          caption: PHOTO_STATUS_LABELS[photo.status],
        }))}
      />
      {data.status === "rejected" ? null : (
        <Button
          title="Agregar una foto"
          onPress={() =>
            router.push({ pathname: "/add-photo/[id]", params: { id } })
          }
        />
      )}
      {data.status === "approved" ? (
        <Button
          variant="secondary"
          title="Ver la ficha"
          onPress={() => router.push({ pathname: "/place/[id]", params: { id } })}
        />
      ) : null}
      {canEdit ? (
        <Button
          title={data.status === "pending" ? "Editar" : "Corregir"}
          variant={data.status === "pending" ? "secondary" : "primary"}
          onPress={() => setEditing(true)}
        />
      ) : null}
      {canEdit && data.possible_duplicates.length ? (
        <View style={styles.duplicates}>
          <Text style={styles.statusTitle}>¿Es alguno de estos?</Text>
          <Text style={styles.text}>
            Ya hay lugares parecidos cerca. Si es el mismo, no hace falta que hagas nada.
          </Text>
          {data.possible_duplicates.map((place) => (
            <PlaceCard key={place.id} place={place} compact />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  name: { fontSize: 26, fontWeight: "800", color: colors.text },
  status: {
    padding: 16,
    gap: 6,
    borderRadius: radius.large,
    backgroundColor: colors.accentSoft,
  },
  statusTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
  text: { fontSize: 16, lineHeight: 23, color: colors.text },
  duplicates: { gap: 12, marginTop: 8 },
});
