import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AuthProvider, useAuth } from "../providers/auth-provider";

function GuardedNavigator() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;
    const inSignIn = segments[0] === "sign-in";
    if (!session && !inSignIn) {
      router.replace("/sign-in");
      return;
    }
    if (session && inSignIn) {
      router.replace("/(tabs)/home");
    }
  }, [loading, session, segments, router]);

  if (loading) {
    return (
      <ThemeProvider value={DefaultTheme}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator />
        </View>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="admin-users" />
      </Stack>
      <StatusBar style="dark" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <GuardedNavigator />
    </AuthProvider>
  );
}
