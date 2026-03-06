import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import { env } from "../lib/env";
import { useAuth, useAuthMeta } from "../providers/auth-provider";
import { AppShell } from "../components/app-shell";

export default function AccountScreen() {
  const { session, signOut } = useAuth();
  const meta = useAuthMeta();
  const isAdmin = Boolean(
    env.adminEmail && session?.user?.email?.toLowerCase() === env.adminEmail.toLowerCase()
  );

  return (
    <AppShell title="Account">
      <View style={styles.card}>
        <Text style={styles.text}>Email: {session?.user?.email || "N/A"}</Text>
        <Text style={styles.text}>Role: {meta.category || "N/A"}</Text>
        <Text style={styles.text}>Approved: {meta.approved ? "Yes" : "Pending"}</Text>
        <Text style={styles.text}>Division: {meta.division || "-"}</Text>
        <Text style={styles.text}>District: {meta.district || "-"}</Text>
        <Text style={styles.text}>Constituency: {meta.constituency || "-"}</Text>
        <Text style={styles.text}>Booth: {meta.booth || "-"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.text}>Pin API: {env.pinServerBaseUrl || "Missing"}</Text>
        <Text style={styles.text}>RPC: {env.rpcUrl || "Missing"}</Text>
        <Text style={styles.text}>Contract: {env.contractAddress || "Missing"}</Text>
      </View>

      {isAdmin && (
        <Pressable style={styles.adminBtn} onPress={() => router.push("/admin-users") }>
          <Text style={styles.btnText}>Open Admin Users</Text>
        </Pressable>
      )}

      <Pressable style={styles.logout} onPress={signOut}>
        <Text style={styles.btnText}>Sign Out</Text>
      </Pressable>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#0d1e42",
    borderColor: "#2c4f8d",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 5,
  },
  text: { color: "#d5e0f4" },
  adminBtn: {
    backgroundColor: "#7f30f2",
    borderRadius: 12,
    alignItems: "center",
    paddingVertical: 12,
  },
  logout: {
    backgroundColor: "#cf4153",
    borderRadius: 12,
    alignItems: "center",
    paddingVertical: 12,
  },
  btnText: { color: "#fff", fontWeight: "700" },
});
