import { router } from "expo-router";
import { useState } from "react";

import { FormScreen } from "../src/components/FormScreen";
import { Button, ErrorText, Field } from "../src/components/ui";
import { useForm } from "../src/hooks/useForm";
import { accounts } from "../src/services/accounts";
import { useAuth } from "../src/store/auth";

export default function SignUp() {
  const { startSession } = useAuth();
  const { errors, sending, submit } = useForm();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const signUp = () =>
    submit(["email", "password"], async () => {
      const result = await accounts.signUp(email.trim(), password);
      if (result.needsCode) {
        router.push({
          pathname: "/verify",
          params: { email: email.trim(), token: result.token },
        });
      } else {
        await startSession(result.token);
      }
    });

  return (
    <FormScreen>
      <Field
        label="Correo"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={errors.email}
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        hint="Al menos 8 caracteres, sin usar solo números."
        error={errors.password}
      />
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      <Button
        title="Crear cuenta"
        onPress={signUp}
        loading={sending}
        disabled={!email.trim() || !password}
      />
      <Button
        title="Ya tengo cuenta"
        variant="link"
        onPress={() => router.replace("/login")}
      />
    </FormScreen>
  );
}
