import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { ApiError } from "../src/services/api";
import { AuthProvider, useAuth } from "../src/store/auth";
import { colors } from "../src/utils/theme";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Repetir solo ayuda si falló la conexión o el servidor.
      retry: (count, error) =>
        count < 1 &&
        !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="dark" />
        <Screens />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function Screens() {
  const { ready, signedIn } = useAuth();
  if (!ready) return null;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Volver" }} />
      <Stack.Screen name="place/[id]" options={{ title: "" }} />
      <Stack.Screen
        name="gallery/[id]"
        options={{
          title: "Fotos",
          headerStyle: { backgroundColor: "#111" },
          headerTintColor: "#fff",
        }}
      />
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="add-photo/[id]" options={{ title: "Agregar una foto" }} />
        <Stack.Screen name="report/[id]" options={{ title: "Reportar foto" }} />
        <Stack.Screen name="my-photos" options={{ title: "Mis fotos" }} />
        <Stack.Screen name="proposals" options={{ title: "Mis lugares" }} />
        <Stack.Screen name="proposal/[id]" options={{ title: "Propuesta" }} />
        <Stack.Screen name="edit-profile" options={{ title: "Editar perfil" }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ title: "Entrar" }} />
        <Stack.Screen name="signup" options={{ title: "Crear cuenta" }} />
        <Stack.Screen name="verify" options={{ title: "Confirma tu correo" }} />
        <Stack.Screen
          name="forgot-password"
          options={{ title: "Recuperar contraseña" }}
        />
      </Stack.Protected>
    </Stack>
  );
}
