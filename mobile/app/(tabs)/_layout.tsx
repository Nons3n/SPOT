import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";

import { colors } from "../../src/utils/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ComponentProps<typeof Ionicons>["color"]; size: number }) => (
    <Ionicons name={name} color={color} size={size} />
  );

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Explorar", headerShown: false, tabBarIcon: icon("compass") }}
      />
      <Tabs.Screen
        name="map"
        options={{ title: "Mapa", headerShown: false, tabBarIcon: icon("map") }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Agregar",
          headerTitle: "Agregar un lugar",
          tabBarIcon: icon("add-circle"),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: "Cuenta", tabBarIcon: icon("person-circle") }}
      />
    </Tabs>
  );
}
