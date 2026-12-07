import { View } from "react-native";
import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/features/store";
import { InTabs } from "@/ui/Screen";
import { colors, fonts } from "@/ui/theme";

/** Simple self-made tab glyphs (no icon font dependency). */
function Glyph({
  name,
  color,
}: {
  name: "home" | "skills" | "stash" | "settings";
  color: string;
}) {
  switch (name) {
    case "home":
      return (
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              width: 14,
              height: 14,
              borderColor: color,
              borderLeftWidth: 3,
              borderTopWidth: 3,
              transform: [{ rotate: "45deg" }],
              marginBottom: -8,
            }}
          />
          <View
            style={{
              width: 18,
              height: 12,
              borderColor: color,
              borderWidth: 3,
              borderTopWidth: 0,
              borderBottomLeftRadius: 3,
              borderBottomRightRadius: 3,
            }}
          />
        </View>
      );
    case "skills":
      return (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3 }}>
          {[8, 14, 20].map((h) => (
            <View
              key={h}
              style={{
                width: 5,
                height: h,
                backgroundColor: color,
                borderRadius: 2,
              }}
            />
          ))}
        </View>
      );
    case "stash":
      return (
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              width: 18,
              height: 7,
              backgroundColor: color,
              borderTopLeftRadius: 9,
              borderTopRightRadius: 9,
            }}
          />
          <View
            style={{
              width: 14,
              height: 11,
              borderColor: color,
              borderWidth: 3,
              borderTopWidth: 0,
              borderBottomLeftRadius: 7,
              borderBottomRightRadius: 7,
            }}
          />
        </View>
      );
    default:
      return (
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            borderWidth: 3,
            borderColor: color,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: color,
            }}
          />
        </View>
      );
  }
}

export default function TabsLayout() {
  const onboarded = useApp((s) => s.settings.onboarded);
  const insets = useSafeAreaInsets();
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <InTabs.Provider value>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.orange,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 12 },
          // Sit above the system navigation (3-button bar or gesture handle) instead of under it.
          tabBarStyle: {
            backgroundColor: colors.white,
            borderTopColor: colors.line,
            height: 60 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 6),
          },
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color }) => (
              <Glyph name="home" color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="skills"
          options={{
            title: "Skills",
            tabBarIcon: ({ color }) => (
              <Glyph name="skills" color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="stash"
          options={{
            title: "Stash",
            tabBarIcon: ({ color }) => (
              <Glyph name="stash" color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Settings",
            tabBarIcon: ({ color }) => (
              <Glyph name="settings" color={String(color)} />
            ),
          }}
        />
      </Tabs>
    </InTabs.Provider>
  );
}
