import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";

import { adminApproveUser, fetchAdminPendingUsers, fetchAdminUsers } from "../lib/api";
import { env } from "../lib/env";
import { useAuth } from "../providers/auth-provider";
import type { AdminUser } from "../types/admin";

export default function AdminUsersScreen() {
  const { session } = useAuth();
  const [pending, setPending] = useState<AdminUser[]>([]);
  const [approved, setApproved] = useState<AdminUser[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const isAdmin = Boolean(
    env.adminEmail && session?.user?.email?.toLowerCase() === env.adminEmail.toLowerCase()
  );

  const load = async () => {
    if (!session?.access_token) return;
    setLoading(true);
    setStatus("");
    try {
      const [p, a] = await Promise.all([
        fetchAdminPendingUsers(session.access_token),
        fetchAdminUsers(session.access_token),
      ]);
      setPending(p.pending || []);
      setApproved((a.users || []).filter((u) => u.approved));
      setStatus("Loaded admin users.");
    } catch (err: any) {
      setStatus(err.message || "Failed to load admin users.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const decide = async (userId: string, approve: boolean) => {
    if (!session?.access_token) return;
    try {
      setStatus(approve ? "Approving..." : "Rejecting...");
      await adminApproveUser({ token: session.access_token, userId, approve });
      await load();
      setStatus(approve ? "Approved." : "Rejected.");
    } catch (err: any) {
      setStatus(err.message || "Action failed.");
    }
  };

  if (!isAdmin) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Admin Users</Text>
        <Text style={styles.text}>Only configured admin account can access this screen.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Pending User Requests</Text>
      <Pressable style={styles.btn} onPress={load} disabled={loading}>
        <Text style={styles.btnText}>{loading ? "Loading..." : "Refresh"}</Text>
      </Pressable>

      {pending.length === 0 && <Text style={styles.text}>No pending users.</Text>}
      {pending.map((u) => (
        <View key={u.id} style={styles.card}>
          <Text style={styles.text}>{u.email}</Text>
          <Text style={styles.text}>{u.category || "N/A"}</Text>
          <Text style={styles.text}>{[u.division, u.district, u.constituency, u.booth].filter(Boolean).join(" / ")}</Text>
          <View style={styles.actionRow}>
            <Pressable style={styles.okBtn} onPress={() => decide(u.id, true)}><Text style={styles.btnText}>Approve</Text></Pressable>
            <Pressable style={styles.warnBtn} onPress={() => decide(u.id, false)}><Text style={styles.btnText}>Reject</Text></Pressable>
          </View>
        </View>
      ))}

      <Text style={styles.title}>Approved Users</Text>
      {approved.length === 0 && <Text style={styles.text}>No approved users.</Text>}
      {approved.map((u) => (
        <View key={u.id} style={styles.card}>
          <Text style={styles.text}>{u.email}</Text>
          <Text style={styles.text}>{u.category || "N/A"}</Text>
          <Text style={styles.text}>{[u.division, u.district, u.constituency, u.booth].filter(Boolean).join(" / ")}</Text>
        </View>
      ))}

      {!!status && <Text style={styles.status}>{status}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b1220", padding: 16 },
  content: { gap: 12 },
  title: { color: "#fff", fontSize: 22, fontWeight: "700", marginTop: 4 },
  text: { color: "#d6e0f4" },
  btn: {
    backgroundColor: "#2f7cff",
    borderRadius: 10,
    alignItems: "center",
    paddingVertical: 10,
  },
  btnText: { color: "#fff", fontWeight: "700" },
  card: {
    backgroundColor: "#101a31",
    borderColor: "#2c3f69",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 5,
  },
  actionRow: { flexDirection: "row", gap: 8, marginTop: 6 },
  okBtn: {
    flex: 1,
    backgroundColor: "#1f9d64",
    borderRadius: 8,
    alignItems: "center",
    paddingVertical: 8,
  },
  warnBtn: {
    flex: 1,
    backgroundColor: "#cf4153",
    borderRadius: 8,
    alignItems: "center",
    paddingVertical: 8,
  },
  status: { color: "#dbe6fb", marginTop: 8 },
});
