import * as React from "react";
import { View, StyleSheet, ViewProps } from "react-native";

type CardProps = ViewProps & {
  children: React.ReactNode;
};

export function Card({ style, children, ...props }: CardProps) {
  return (
    <View style={[styles.card, style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },


  cardHeader: {
    gap: 6,
    paddingHorizontal: 4,
    paddingTop: 4,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },

  cardDescription: {
    fontSize: 14,
    color: "#555",
  },

  cardAction: {
    alignSelf: "flex-end",
  },

  cardContent: {
    paddingVertical: 8,
  },

  cardFooter: {
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
});
