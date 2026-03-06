import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";

import { fetchApproved } from "../lib/api";
import { computeSummary, fromApproved } from "../lib/records";
import type { RecordView } from "../lib/records";
import { AppShell } from "../components/app-shell";

export default function SummaryScreen() {
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [constituency, setConstituency] = useState("");
  const [booth, setBooth] = useState("");
  const [rows, setRows] = useState<RecordView[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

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
      setRows((res.items || []).map(fromApproved));
      setStatus(`Loaded ${res.items?.length || 0} records.`);
    } catch (err: any) {
      setStatus(err.message || "Failed to load records.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const summary = useMemo(() => computeSummary(rows), [rows]);

  return (
    <AppShell title="Summary">
      <View style={styles.filters}>
        <TextInput style={styles.input} placeholder="Division" placeholderTextColor="#8ea0c6" value={division} onChangeText={setDivision} />
        <TextInput style={styles.input} placeholder="District" placeholderTextColor="#8ea0c6" value={district} onChangeText={setDistrict} />
        <TextInput style={styles.input} placeholder="Constituency" placeholderTextColor="#8ea0c6" value={constituency} onChangeText={setConstituency} />
        <TextInput style={styles.input} placeholder="Booth" placeholderTextColor="#8ea0c6" value={booth} onChangeText={setBooth} />
        <Pressable style={styles.btn} onPress={load} disabled={loading}>
          <Text style={styles.btnText}>{loading ? "Loading..." : "Apply Filters"}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.metric}>Total Voters: {summary.totalVoters}</Text>
        <Text style={styles.metric}>Total Votes Cast: {summary.totalVotes}</Text>
        <Text style={styles.metric}>Turnout: {summary.turnoutPct.toFixed(2)}%</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.metric}>Party Totals</Text>
        {summary.parties.length === 0 && <Text style={styles.text}>No party data.</Text>}
        {summary.parties.map((p) => (
          <Text key={p.name} style={styles.text}>{p.name}: {p.votes}</Text>
        ))}
      </View>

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
  metric: { color: "#d6e0f4", fontSize: 16, fontWeight: "600" },
  text: { color: "#d6e0f4" },
  status: { color: "#dbe6fb" },
});
