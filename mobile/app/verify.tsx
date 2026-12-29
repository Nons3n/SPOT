import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import { FormScreen } from "../src/components/FormScreen";
import { Button, ErrorText, Field } from "../src/components/ui";
import { useForm } from "../src/hooks/useForm";
import { accounts } from "../src/services/accounts";
import { useAuth } from "../src/store/auth";
import { colors } from "../src/utils/theme";

export default function Verify() {
  const { email, token } = useLocalSearchParams<{ email: string; token: string }>();
  const { startSession } = useAuth();
  const { errors, sending, submit } = useForm();
  const [code, setCode] = useState("");

  const verify = () =>
    submit(["key"], async () => {
      const result = await accounts.verifyEmail(code, token);
      await startSession(result.token);
    });

  return (
    <FormScreen>
      <Text style={styles.text}>
        Enviamos un código a {email}. Escríbelo aquí para terminar.
      </Text>
      <Field
        label="Código"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="one-time-code"
        error={errors.key}
      />
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      <Button
        title="Confirmar"
        onPress={verify}
        loading={sending}
        disabled={!code.trim()}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 16, lineHeight: 24, color: colors.text },
});
