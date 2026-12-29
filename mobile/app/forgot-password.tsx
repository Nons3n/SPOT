import { router } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";

import { FormScreen } from "../src/components/FormScreen";
import { Button, ErrorText, Field } from "../src/components/ui";
import { useForm } from "../src/hooks/useForm";
import { accounts } from "../src/services/accounts";
import { colors } from "../src/utils/theme";

export default function ForgotPassword() {
  const { errors, sending, submit } = useForm();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");

  if (!token) {
    return (
      <FormScreen>
        <Text style={styles.text}>
          Escribe tu correo y te enviaremos un código para cambiar la contraseña.
        </Text>
        <Field
          label="Correo"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />
        {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
        <Button
          title="Enviar código"
          loading={sending}
          disabled={!email.trim()}
          onPress={() =>
            submit(["email"], async () => {
              setToken((await accounts.requestReset(email.trim())).token);
            })
          }
        />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <Text style={styles.text}>
        Si {email.trim()} tiene una cuenta, le llegará un código.
      </Text>
      <Field
        key="code"
        label="Código"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="one-time-code"
        error={errors.key}
      />
      <Field
        label="Contraseña nueva"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        error={errors.password}
      />
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      <Button
        title="Cambiar contraseña"
        loading={sending}
        disabled={!code.trim() || !password}
        onPress={() =>
          submit(["key", "password"], async () => {
            await accounts.resetPassword(code, password, token);
            Alert.alert("Contraseña cambiada", "Ya puedes entrar con la nueva.");
            router.dismissTo("/login");
          })
        }
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 16, lineHeight: 24, color: colors.text },
});
