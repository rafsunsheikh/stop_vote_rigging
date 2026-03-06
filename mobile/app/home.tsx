import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { createPending } from "../lib/api";
import { env } from "../lib/env";
import { useAuth, useAuthMeta } from "../providers/auth-provider";
import { AppShell } from "../components/app-shell";

export default function HomeScreen() {
  const { session } = useAuth();
  const meta = useAuthMeta();

  const [dataJson, setDataJson] = useState("");
  const [cid, setCid] = useState("");
  const [expectedAgents, setExpectedAgents] = useState("1");
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = Boolean(meta.approved) && meta.category === "Presiding officer";

  const onCreatePending = async () => {
    setSubmitting(true);
    setStatus("");
    try {
      if (!session?.access_token) throw new Error("Session missing. Please sign in again.");
      if (!dataJson.trim()) throw new Error("Payload JSON is required.");
      if (!cid.trim()) throw new Error("CID is required.");
      JSON.parse(dataJson);
      const expected = Number(expectedAgents);
      if (!Number.isFinite(expected) || expected <= 0) {
        throw new Error("Expected agents must be greater than 0.");
      }

      await createPending({
        data: dataJson,
        cid: cid.trim(),
        expectedAgents: expected,
        token: session.access_token,
      });

      setStatus("Pending result created.");
      setDataJson("");
      setCid("");
    } catch (err: any) {
      setStatus(err.message || "Failed to create pending result.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Dashboard">
      <Text style={styles.sub}>Email: {session?.user?.email || "N/A"}</Text>
      <Text style={styles.sub}>Role: {meta.category || "N/A"}</Text>
      <Text style={styles.sub}>Approved: {meta.approved ? "Yes" : "Pending"}</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Environment</Text>
        <Text style={styles.cardText}>Pin API: {env.pinServerBaseUrl || "Missing"}</Text>
        <Text style={styles.cardText}>Contract: {env.contractAddress || "Missing"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Create Pending Result</Text>
        {!canSubmit && (
          <Text style={styles.warn}>Only approved Presiding officers can submit pending results.</Text>
        )}

        <Text style={styles.label}>Payload JSON</Text>
        <TextInput
          style={[styles.input, styles.area]}
          multiline
          numberOfLines={8}
          textAlignVertical="top"
          value={dataJson}
          onChangeText={setDataJson}
          placeholder='{"division":"Dhaka","district":"Dhaka","boothName":"Booth-1","parties":[{"name":"A","votes":100}]}'
          placeholderTextColor="#8ea0c6"
          editable={canSubmit}
        />

        <Text style={styles.label}>CID</Text>
        <TextInput
          style={styles.input}
          value={cid}
          onChangeText={setCid}
          placeholder="bafy..."
          placeholderTextColor="#8ea0c6"
          editable={canSubmit}
        />

        <Text style={styles.label}>Expected signatures</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={expectedAgents}
          onChangeText={setExpectedAgents}
          editable={canSubmit}
        />

        <Pressable
          style={[styles.submit, (!canSubmit || submitting) && styles.disabled]}
          disabled={!canSubmit || submitting}
          onPress={onCreatePending}
        >
          <Text style={styles.submitText}>{submitting ? "Submitting..." : "Create Pending"}</Text>
        </Pressable>
      </View>

      {!!status && <Text style={styles.status}>{status}</Text>}
      <Text style={styles.note}>Warning: data is public and permanent once finalized.</Text>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  sub: { color: "#c0cee5" },
  card: {
    backgroundColor: "#0d1e42",
    borderColor: "#2c4f8d",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  cardTitle: { color: "#fff", fontSize: 17, fontWeight: "700" },
  cardText: { color: "#c6d4ec" },
  label: { color: "#d2def4", fontWeight: "600", marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: "#345a9d",
    borderRadius: 10,
    backgroundColor: "#0f224b",
    color: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  area: { minHeight: 130 },
  warn: { color: "#f8b572" },
  submit: {
    marginTop: 8,
    backgroundColor: "#3e7fff",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  submitText: { color: "#fff", fontWeight: "700" },
  disabled: { opacity: 0.5 },
  status: { color: "#dbe6fb" },
  note: { color: "#8ca0c7", fontSize: 12 },
});
