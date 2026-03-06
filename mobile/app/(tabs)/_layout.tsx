import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

function tabIcon(name: string, focused: boolean, color: string, size: number) {
  switch (name) {
    case "home":
      return <Ionicons name={focused ? "grid" : "grid-outline"} size={size} color={color} />;
    case "pending":
      return (
        <Ionicons name={focused ? "hourglass" : "hourglass-outline"} size={size} color={color} />
      );
    case "approved":
      return (
        <Ionicons
          name={focused ? "checkmark-done-circle" : "checkmark-done-circle-outline"}
          size={size}
          color={color}
        />
      );
    case "summary":
      return (
        <Ionicons name={focused ? "pie-chart" : "pie-chart-outline"} size={size} color={color} />
      );
    case "verify":
      return (
        <Ionicons
          name={focused ? "shield-checkmark" : "shield-checkmark-outline"}
          size={size}
          color={color}
        />
      );
    case "account":
      return (
        <Ionicons
          name={focused ? "person-circle" : "person-circle-outline"}
          size={size}
          color={color}
        />
      );
    default:
      return <Ionicons name="ellipse-outline" size={size} color={color} />;
  }
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#ff8d12",
        tabBarInactiveTintColor: "#adb5c4",
        tabBarActiveBackgroundColor: "#f3e8ff",
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "#ece9f4",
          borderTopWidth: 1,
          height: 76,
          paddingTop: 8,
          paddingBottom: 10,
          borderTopLeftRadius: 18,
          borderTopRightRadius: 18,
        },
        tabBarItemStyle: {
          borderRadius: 14,
          marginHorizontal: 2,
          marginVertical: 4,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: "700",
        },
        tabBarIcon: ({ color, size, focused }) => tabIcon(route.name, focused, color, size),
      })}
    >
      <Tabs.Screen name="home" options={{ title: "Dashboard" }} />
      <Tabs.Screen name="pending" options={{ title: "Pending" }} />
      <Tabs.Screen name="approved" options={{ title: "Approved" }} />
      <Tabs.Screen name="summary" options={{ title: "Summary" }} />
      <Tabs.Screen name="verify" options={{ title: "Verify" }} />
      <Tabs.Screen name="account" options={{ title: "Account" }} />
    </Tabs>
  );
}
