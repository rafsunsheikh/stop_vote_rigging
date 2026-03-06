import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { fetchRecords } from "../lib/api";
import { fromRecordRow } from "../lib/records";
import type { RecordView } from "../lib/records";
import { AppShell } from "../components/app-shell";

export default function VerifyScreen() {
  const [tx, setTx] = useState("");
  const [record, setRecord] = useState<RecordView | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const verify = async () => {
    setLoading(true);
    setStatus("");
    setRecord(null);
    try {
      const hash = tx.trim();
      if (!hash.startsWith("0x")) throw new Error("Enter a valid tx hash.");
      const res = await fetchRecords();
      const match = (res.items || []).find((r) => r.tx?.toLowerCase() === hash.toLowerCase());
      if (!match) throw new Error("No record found for this transaction hash.");
      setRecord(fromRecordRow(match));
      setStatus("Record verified from chain/explorer data.");
    } catch (err: any) {
      setStatus(err.message || "Verify failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="Verify">
      <TextInput
        style={styles.input}
        value={tx}
        onChangeText={setTx}
        placeholder="0x..."
        placeholderTextColor="#8ea0c6"
        autoCapitalize="none"
      />
      <Pressable style={styles.btn} onPress={verify} disabled={loading}>
        <Text style={styles.btnText}>{loading ? "Checking..." : "Verify"}</Text>
      </Pressable>

      {record && (
        <View style={styles.card}>
          <Text style={styles.title}>Verified Record</Text>
          <Text style={styles.text}>Tx: {record.tx}</Text>
          <Text style={styles.text}>CID: {record.cid}</Text>
          <Text style={styles.text}>Timestamp: {record.executedAt || "N/A"}</Text>
          <Text style={styles.text}>Location: {record.division} / {record.district} / {record.constituency} / {record.booth}</Text>
          <Text style={styles.text}>Total Voters: {record.totalVoters}</Text>
          <Text style={styles.text}>Total Votes: {record.totalVotes}</Text>
        </View>
      )}

      {!!status && <Text style={styles.status}>{status}</Text>}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: "#345a9d",
    borderRadius: 10,
    backgroundColor: "#0f224b",
    color: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  btn: {
    backgroundColor: "#7f30f2",
    borderRadius: 12,
    alignItems: "center",
    paddingVertical: 10,
  },
  btnText: { color: "#fff", fontWeight: "700" },
  card: {
    backgroundColor: "#0d1e42",
    borderColor: "#2c4f8d",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  title: { color: "#fff", fontSize: 17, fontWeight: "700" },
  text: { color: "#d6e0f4" },
  status: { color: "#dbe6fb" },
});
