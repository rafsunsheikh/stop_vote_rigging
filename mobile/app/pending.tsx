import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";

import { fetchPending, finalizePending, signPending } from "../lib/api";
import { useAuth, useAuthMeta } from "../providers/auth-provider";
import type { PendingResult } from "../types/pending";
import { AppShell } from "../components/app-shell";

export default function PendingScreen() {
  const { session } = useAuth();
  const meta = useAuthMeta();
  const [items, setItems] = useState<PendingResult[]>([]);
  const [txById, setTxById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    if (!session?.access_token) return;
    setLoading(true);
    setStatus("");
    try {
      const res = await fetchPending(session.access_token);
      setItems(res.items || []);
      setStatus(`Loaded ${res.items?.length || 0} pending items.`);
    } catch (err: any) {
      setStatus(err.message || "Failed to load pending items.");
    } finally {
      setLoading(false);
    }
  }, [session?.access_token]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onSign = async (id: string) => {
    if (!session?.access_token) return;
    try {
      setStatus("Signing...");
      await signPending(id, session.access_token);
      await load();
      setStatus("Signed.");
    } catch (err: any) {
      setStatus(err.message || "Sign failed.");
    }
  };

  const onFinalize = async (id: string) => {
    if (!session?.access_token) return;
    const tx = (txById[id] || "").trim();
    if (!tx.startsWith("0x")) {
      setStatus("Enter a valid tx hash.");
      return;
    }
    try {
      setStatus("Finalizing...");
      await finalizePending(id, tx, session.access_token);
      await load();
      setStatus("Finalized.");
    } catch (err: any) {
      setStatus(err.message || "Finalize failed.");
    }
  };

  return (
    <AppShell title="Pending" scroll>
      <Pressable style={styles.refreshBtn} onPress={load} disabled={loading}>
        <Text style={styles.btnText}>{loading ? "Loading..." : "Refresh"}</Text>
      </Pressable>

      {items.length === 0 && <Text style={styles.empty}>No pending records.</Text>}
      {items.map((item) => {
        const signed = item.signed_agents?.length || 0;
        const expected = item.expected_agents || 0;
        const signedByMe = Boolean(
          session?.user?.email && (item.signed_agents || []).includes(session.user.email)
        );
        const canSign = meta.category === "Pooling agents" && !signedByMe;
        const canFinalize =
          meta.category === "Presiding officer" &&
          item.presiding_email === session?.user?.email &&
          signed >= expected &&
          !item.tx_hash;

        return (
          <View key={item.id} style={styles.card}>
            <Text style={styles.text}>ID: {item.id}</Text>
            <Text style={styles.text}>CID: {item.cid}</Text>
            <Text style={styles.text}>Signatures: {signed}/{expected}</Text>
            {!!item.tx_hash && <Text style={styles.text}>Tx: {item.tx_hash}</Text>}

            {canSign && (
              <Pressable style={styles.actionBtn} onPress={() => onSign(item.id)}>
                <Text style={styles.btnText}>Sign</Text>
              </Pressable>
            )}

            {canFinalize && (
              <View style={{ gap: 8, marginTop: 8 }}>
                <TextInput
                  style={styles.input}
                  placeholder="Tx hash (0x...)"
                  placeholderTextColor="#8ea0c6"
                  value={txById[item.id] || ""}
                  onChangeText={(val) => setTxById((prev) => ({ ...prev, [item.id]: val }))}
                />
                <Pressable style={styles.actionBtn} onPress={() => onFinalize(item.id)}>
                  <Text style={styles.btnText}>Finalize with Tx</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}

      {!!status && <Text style={styles.status}>{status}</Text>}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  refreshBtn: {
    backgroundColor: "#7f30f2",
    borderRadius: 12,
    alignItems: "center",
    paddingVertical: 10,
  },
  empty: { color: "#9dafd3" },
  card: {
    backgroundColor: "#0d1e42",
    borderColor: "#2c4f8d",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  text: { color: "#d5e0f4" },
  input: {
    borderWidth: 1,
    borderColor: "#345a9d",
    borderRadius: 10,
    backgroundColor: "#0f224b",
    color: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  actionBtn: {
    marginTop: 8,
    backgroundColor: "#3e7fff",
    borderRadius: 12,
    alignItems: "center",
    paddingVertical: 10,
  },
  btnText: { color: "#fff", fontWeight: "700" },
  status: { color: "#dbe6fb" },
});
