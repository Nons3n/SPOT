import { router } from "expo-router";
import { useState } from "react";

import { FormScreen } from "../src/components/FormScreen";
import { Button, ErrorText, Field } from "../src/components/ui";
import { useForm } from "../src/hooks/useForm";
import { accounts } from "../src/services/accounts";
import { useAuth } from "../src/store/auth";

export default function Login() {
  const { startSession } = useAuth();
  const { errors, sending, submit } = useForm();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const signIn = () =>
    submit(["email", "password"], async () => {
      const result = await accounts.signIn(email.trim(), password);
      if (result.needsCode) {
        router.push({
          pathname: "/verify",
          params: { email: email.trim(), token: result.token },
        });
      } else {
        // Al iniciar la sesión, el navegador cierra estas pantallas solo.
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
        autoComplete="current-password"
        error={errors.password}
      />
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      <Button
        title="Entrar"
        onPress={signIn}
        loading={sending}
        disabled={!email.trim() || !password}
      />
      <Button
        title="Olvidé mi contraseña"
        variant="link"
        onPress={() => router.push("/forgot-password")}
      />
      <Button
        title="Crear una cuenta"
        variant="link"
        onPress={() => router.replace("/signup")}
      />
    </FormScreen>
  );
}
