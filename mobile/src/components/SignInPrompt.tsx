import { router } from "expo-router";

import { Button, Message } from "./ui";

export function SignInPrompt({ title, text }: { title: string; text: string }) {
  return (
    <Message title={title} text={text}>
      <Button title="Crear cuenta" onPress={() => router.push("/signup")} />
      <Button
        title="Ya tengo cuenta"
        variant="link"
        onPress={() => router.push("/login")}
      />
    </Message>
  );
}
