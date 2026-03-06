import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { envIssues } from "../lib/env";
import { useAuth } from "../providers/auth-provider";

const ROLE_OPTIONS = [
  "Visitor",
  "Pooling agents",
  "Presiding officer",
  "Returning officer",
  "District Commission Office",
  "District Election Commission Office",
  "Election Commission HQ",
];

export default function SignInScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [category, setCategory] = useState("Visitor");
  const [fullName, setFullName] = useState("");
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [constituency, setConstituency] = useState("");
  const [booth, setBooth] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const issues = useMemo(() => envIssues(), []);

  const submit = async () => {
    setBusy(true);
    setStatus("");
    try {
      if (mode === "signin") {
        await signIn(email.trim(), password);
        setStatus("Signed in.");
      } else {
        if (password.length < 8) throw new Error("Password must be at least 8 characters.");
        if (password !== confirm) throw new Error("Passwords do not match.");
        await signUp({
          email: email.trim(),
          password,
          category,
          fullName,
          division,
          district,
          constituency,
          booth,
        });
        setStatus("Sign-up submitted. Wait for admin approval.");
      }
    } catch (err: any) {
      setStatus(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>IntegriVote Mobile</Text>
        <Text style={styles.subtitle}>Sign in to continue.</Text>

        {issues.length > 0 && (
          <View style={styles.warnCard}>
            <Text style={styles.warnTitle}>Missing environment values:</Text>
            {issues.map((x) => (
              <Text key={x} style={styles.warnText}>
                - {x}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.modeRow}>
          <Pressable
            onPress={() => setMode("signin")}
            style={[styles.modeBtn, mode === "signin" && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, mode === "signin" && styles.modeTextActive]}>Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => setMode("signup")}
            style={[styles.modeBtn, mode === "signup" && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, mode === "signup" && styles.modeTextActive]}>Sign Up</Text>
          </Pressable>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#8ea0c6"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#8ea0c6"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {mode === "signup" && (
          <>
            <TextInput
              style={styles.input}
              placeholder="Confirm password"
              placeholderTextColor="#8ea0c6"
              secureTextEntry
              value={confirm}
              onChangeText={setConfirm}
            />
            <TextInput
              style={styles.input}
              placeholder="Role (e.g., Presiding officer)"
              placeholderTextColor="#8ea0c6"
              value={category}
              onChangeText={setCategory}
            />
            <Text style={styles.hint}>Allowed roles: {ROLE_OPTIONS.join(", ")}</Text>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              placeholderTextColor="#8ea0c6"
              value={fullName}
              onChangeText={setFullName}
            />
            <TextInput
              style={styles.input}
              placeholder="Division"
              placeholderTextColor="#8ea0c6"
              value={division}
              onChangeText={setDivision}
            />
            <TextInput
              style={styles.input}
              placeholder="District"
              placeholderTextColor="#8ea0c6"
              value={district}
              onChangeText={setDistrict}
            />
            <TextInput
              style={styles.input}
              placeholder="Constituency"
              placeholderTextColor="#8ea0c6"
              value={constituency}
              onChangeText={setConstituency}
            />
            <TextInput
              style={styles.input}
              placeholder="Booth"
              placeholderTextColor="#8ea0c6"
              value={booth}
              onChangeText={setBooth}
            />
          </>
        )}

        <Pressable style={[styles.submit, busy && styles.disabled]} disabled={busy} onPress={submit}>
          <Text style={styles.submitText}>{busy ? "Please wait..." : mode === "signin" ? "Sign In" : "Create Account"}</Text>
        </Pressable>

        {!!status && <Text style={styles.status}>{status}</Text>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b1220" },
  content: { padding: 20, paddingTop: 56, gap: 12 },
  title: { color: "#ffffff", fontSize: 28, fontWeight: "700" },
  subtitle: { color: "#bfccde" },
  warnCard: {
    borderWidth: 1,
    borderColor: "#d08f2f",
    backgroundColor: "#2c200f",
    borderRadius: 10,
    padding: 10,
    gap: 2,
  },
  warnTitle: { color: "#ffdfad", fontWeight: "700" },
  warnText: { color: "#ffdfad" },
  modeRow: { flexDirection: "row", gap: 8 },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#314362",
    borderRadius: 10,
    backgroundColor: "#101a31",
    alignItems: "center",
  },
  modeBtnActive: { backgroundColor: "#2f7cff", borderColor: "#2f7cff" },
  modeText: { color: "#d2dcf2", fontWeight: "600" },
  modeTextActive: { color: "#ffffff" },
  input: {
    borderWidth: 1,
    borderColor: "#314362",
    borderRadius: 10,
    backgroundColor: "#101a31",
    color: "#ffffff",
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  hint: { color: "#90a3c8", fontSize: 12 },
  submit: {
    backgroundColor: "#2f7cff",
    borderRadius: 10,
    alignItems: "center",
    paddingVertical: 12,
    marginTop: 4,
  },
  submitText: { color: "#ffffff", fontWeight: "700" },
  disabled: { opacity: 0.6 },
  status: { color: "#d5dff3", marginTop: 6 },
});
