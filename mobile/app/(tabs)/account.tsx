import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { SignInPrompt } from "../../src/components/SignInPrompt";
import { Button, ErrorState, Loading } from "../../src/components/ui";
import { accounts } from "../../src/services/accounts";
import { useAuth } from "../../src/store/auth";
import { colors, radius } from "../../src/utils/theme";

export default function Account() {
  const { signedIn, signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const me = useQuery({
    queryKey: ["mine", "account"],
    queryFn: accounts.me,
    enabled: signedIn,
  });

  if (!signedIn) {
    return (
      <SignInPrompt
        title="Tu cuenta en SPOT"
        text="Crea una cuenta para agregar lugares y seguir su revisión."
      />
    );
  }
  if (me.isPending) return <Loading />;
  if (me.isError) return <ErrorState message={me.error.message} onRetry={me.refetch} />;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.name}>{me.data.display_name || "Sin nombre todavía"}</Text>
        <Text style={styles.email}>{me.data.email}</Text>
        {me.data.bio ? <Text style={styles.bio}>{me.data.bio}</Text> : null}
      </View>
      <Button title="Mis lugares" onPress={() => router.push("/proposals")} />
      <Button
        title="Mis fotos"
        variant="secondary"
        onPress={() => router.push("/my-photos")}
      />
      <Button
        title="Editar perfil"
        variant="secondary"
        onPress={() => router.push("/edit-profile")}
      />
      <Button
        title="Cerrar sesión"
        variant="link"
        loading={leaving}
        onPress={async () => {
          setLeaving(true);
          await signOut();
          setLeaving(false);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  card: {
    padding: 20,
    gap: 4,
    marginBottom: 8,
    borderRadius: radius.large,
    backgroundColor: colors.surface,
  },
  name: { fontSize: 22, fontWeight: "700", color: colors.text },
  email: { fontSize: 15, color: colors.muted },
  bio: { marginTop: 8, fontSize: 16, lineHeight: 23, color: colors.text },
});
