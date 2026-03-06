import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";

import { fetchApproved } from "../lib/api";
import { fromApproved } from "../lib/records";
import type { RecordView } from "../lib/records";
import { AppShell } from "../components/app-shell";

export default function ApprovedScreen() {
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [constituency, setConstituency] = useState("");
  const [booth, setBooth] = useState("");
  const [items, setItems] = useState<RecordView[]>([]);
  const [selected, setSelected] = useState<RecordView | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const load = async () => {
    setLoading(true);
    setStatus("");
    try {
      const res = await fetchApproved({
        division: division || undefined,
        district: district || undefined,
        constituency: constituency || undefined,
        booth: booth || undefined,
      });
      setItems((res.items || []).map(fromApproved));
      setStatus(`Loaded ${res.items?.length || 0} approved records.`);
    } catch (err: any) {
      setStatus(err.message || "Failed to load approved records.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const turnout = useMemo(() => {
    const voters = items.reduce((s, x) => s + x.totalVoters, 0);
    const votes = items.reduce((s, x) => s + x.totalVotes, 0);
    return voters > 0 ? ((votes / voters) * 100).toFixed(2) : "0.00";
  }, [items]);

  return (
    <AppShell title="Approved">
      <View style={styles.filters}>
        <TextInput style={styles.input} placeholder="Division" placeholderTextColor="#8ea0c6" value={division} onChangeText={setDivision} />
        <TextInput style={styles.input} placeholder="District" placeholderTextColor="#8ea0c6" value={district} onChangeText={setDistrict} />
        <TextInput style={styles.input} placeholder="Constituency" placeholderTextColor="#8ea0c6" value={constituency} onChangeText={setConstituency} />
        <TextInput style={styles.input} placeholder="Booth" placeholderTextColor="#8ea0c6" value={booth} onChangeText={setBooth} />
        <Pressable style={styles.btn} onPress={load} disabled={loading}>
          <Text style={styles.btnText}>{loading ? "Loading..." : "Search"}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.text}>Records: {items.length}</Text>
        <Text style={styles.text}>Turnout: {turnout}%</Text>
      </View>

      {items.map((r) => (
        <Pressable key={r.tx} style={styles.row} onPress={() => setSelected(r)}>
          <Text style={styles.rowTitle}>{r.tx}</Text>
          <Text style={styles.text}>{r.division} / {r.district} / {r.constituency} / {r.booth}</Text>
          <Text style={styles.text}>Voters: {r.totalVoters}  Votes: {r.totalVotes}</Text>
        </Pressable>
      ))}

      {selected && (
        <View style={styles.card}>
          <Text style={styles.rowTitle}>Record Detail</Text>
          <Text style={styles.text}>Tx: {selected.tx}</Text>
          <Text style={styles.text}>CID: {selected.cid}</Text>
          <Text style={styles.text}>Timestamp: {selected.executedAt || "N/A"}</Text>
        </View>
      )}

      {!!status && <Text style={styles.status}>{status}</Text>}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  filters: { gap: 8 },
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
  row: {
    backgroundColor: "#0d1e42",
    borderColor: "#2c4f8d",
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    gap: 2,
  },
  rowTitle: { color: "#9ec2ff", fontWeight: "700" },
  text: { color: "#d6e0f4" },
  status: { color: "#dbe6fb" },
});
