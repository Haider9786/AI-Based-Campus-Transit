import React from "react";
import { View, Text, StyleSheet } from "react-native";

type BadgeProps = {
  variant?: "default" | "success" | "warning" | "error";
  children: React.ReactNode;
  style?: any;
};

function getVariantStyle(variant: string) {
  switch (variant) {
    case "success":
      return { backgroundColor: "#4CAF50" };
    case "warning":
      return { backgroundColor: "#FFC107" };
    case "error":
      return { backgroundColor: "#F44336" };
    default:
      return { backgroundColor: "#E0E0E0" };
  }
}

export function Badge({ variant = "default", style, children, ...props }: BadgeProps) {
  const variantStyle = getVariantStyle(variant);
  return (
    <View style={[styles.badge, variantStyle, style]} {...props}>
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#000",
  },
});
