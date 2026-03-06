import type { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type AppShellProps = PropsWithChildren<{
  title: string;
  scroll?: boolean;
}>;

export function AppShell({ title, scroll = true, children }: AppShellProps) {
  return (
    <SafeAreaView style={styles.safe} edges={["left", "right"]}>
      <View style={styles.topHeader}>
        <View style={styles.waveOrange} />
        <View style={styles.wavePurple} />
        <View style={styles.wavePurpleSmall} />
        <Text style={styles.topTitle}>{title}</Text>
      </View>
      <View style={styles.bodyWrap}>
        {scroll ? (
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        ) : (
          <View style={styles.content}>{children}</View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f7f8fc" },
  topHeader: {
    backgroundColor: "#f7f8fc",
    minHeight: 118,
    paddingTop: 52,
    paddingBottom: 18,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  waveOrange: {
    position: "absolute",
    top: -105,
    right: -82,
    width: 220,
    height: 180,
    borderRadius: 120,
    backgroundColor: "#ff970f",
  },
  wavePurple: {
    position: "absolute",
    top: -118,
    left: -72,
    width: 230,
    height: 190,
    borderRadius: 124,
    backgroundColor: "#892fe8",
  },
  wavePurpleSmall: {
    position: "absolute",
    top: -42,
    right: 52,
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: "#9f49f9",
    opacity: 0.88,
  },
  topTitle: {
    color: "#262833",
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  bodyWrap: {
    flex: 1,
    backgroundColor: "#041738",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: "hidden",
  },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 22 },
});
