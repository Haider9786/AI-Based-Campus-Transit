import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Route {
  id: string;
  name: string;
  description: string;
  stops: number;
  duration: string;
  frequency: string;
  isFavorite: boolean;
  color: string;
}

const mockRoutes: Route[] = [
  {
    id: "A",
    name: "Route A",
    description: "Dhudihal → Mona → Chak nurung → Ashraf town → Pindi Bypass → University of Chakwal",
    stops: 6,
    duration: "25 min",
    frequency: "Every 4 min",
    isFavorite: true,
    color: "#3B82F6"
  },
  {
    id: "B",
    name: "Route B",
    description: "Balkassar → Mureed → Complex → Odherwal → D-watson → 15 Chowk → Unversity of Chakwal" ,
    stops: 6,
    duration: "20 min",
    frequency: "Every 15 min",
    isFavorite: false,
    color: "#22C55E"
  },
  {
    id: "C",
    name: "Route C",
    description: "Mulhal Mughlan → Choa Saidan Shah → Khanpur → Saigol Abad → Khewal (A/B) → Khewal main stop → Chital → Dab → Choa Chowk → University of Chakwal",
    stops: 10,
    duration: "35 min",
    frequency: "Every 20 min",
    isFavorite: true,
    color: "#A855F7"
  }
];

export default function RoutesList() {
  const [routes, setRoutes] = useState(mockRoutes);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);

  const toggleFavorite = (routeId: string) => {
    setRoutes(routes.map(route =>
      route.id === routeId ? { ...route, isFavorite: !route.isFavorite } : route
    ));
  };

  return (
    <ScrollView style={{ padding: 16 }}>
      <Text style={styles.heading}>All Routes</Text>
      <Text style={styles.subHeading}>Select a route to view details</Text>

      {/* FAVORITES */}
      {routes.some(r => r.isFavorite) && (
        <View>
          <Text style={styles.sectionTitle}>Favorites</Text>
          {routes.filter(r => r.isFavorite).map(route => (
            <RouteCard
              key={route.id}
              route={route}
              isExpanded={selectedRoute === route.id}
              onToggle={() =>
                setSelectedRoute(selectedRoute === route.id ? null : route.id)
              }
              onToggleFavorite={() => toggleFavorite(route.id)}
            />
          ))}
        </View>
      )}

      {/* ALL ROUTES */}
      <Text style={styles.sectionTitle}>All Routes</Text>
      {routes.map(route => (
        <RouteCard
          key={route.id}
          route={route}
          isExpanded={selectedRoute === route.id}
          onToggle={() =>
            setSelectedRoute(selectedRoute === route.id ? null : route.id)
          }
          onToggleFavorite={() => toggleFavorite(route.id)}
        />
      ))}
    </ScrollView>
  );
}

function RouteCard({
  route,
  isExpanded,
  onToggle,
  onToggleFavorite
}: {
  route: Route;
  isExpanded: boolean;
  onToggle: () => void;
  onToggleFavorite: () => void;
}) {
  return (
    <TouchableOpacity style={styles.card} onPress={onToggle}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBox, { backgroundColor: route.color }]}>
          <Text style={styles.iconText}>{route.id}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>{route.name}</Text>

            {/* FAVORITE BUTTON */}
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                onToggleFavorite();
              }}
            >
              <Ionicons
                name={route.isFavorite ? "star" : "star-outline"}
                size={22}
                color={route.isFavorite ? "#FACC15" : "#94A3B8"}
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.description}>{route.description}</Text>

          {/* BADGES */}
          <View style={styles.badgesRow}>
            <View style={styles.badge}>
              <Ionicons name="location" size={14} color="#555" />
              <Text style={styles.badgeText}>{route.stops} stops</Text>
            </View>

            <View style={styles.badge}>
              <Ionicons name="time" size={14} color="#555" />
              <Text style={styles.badgeText}>{route.duration}</Text>
            </View>

            <View style={styles.badgeOutline}>
              <Text style={styles.badgeText}>{route.frequency}</Text>
            </View>
          </View>

          {/* EXPANDED CONTENT */}
          {isExpanded && (
            <View style={styles.expandedBox}>
              <Text style={styles.sectionLabel}>Schedule</Text>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>First bus:</Text>
                <Text>6:30 AM</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Last bus:</Text>
                <Text>10:00 PM</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Frequency:</Text>
                <Text>{route.frequency}</Text>
              </View>

              <TouchableOpacity style={styles.button}>
                <Text style={styles.buttonText}>View on Map</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 20, fontWeight: "600", marginBottom: 4 },
  subHeading: { fontSize: 14, color: "#64748B", marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "500", marginVertical: 12, color: "#334155" },

  card: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    elevation: 2
  },

  cardHeader: { flexDirection: "row", gap: 12 },
  iconBox: {
    width: 45,
    height: 45,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center"
  },
  iconText: { color: "#fff", fontSize: 18, fontWeight: "600" },

  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4
  },

  cardTitle: { fontSize: 15, fontWeight: "500", flexShrink: 1 },
  description: { color: "#64748B", marginBottom: 6 },

  badgesRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },

  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },

  badgeOutline: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },

  badgeText: { fontSize: 12, marginLeft: 4, color: "#334155" },

  expandedBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#CBD5E1",
    gap: 10
  },

  sectionLabel: { fontSize: 14, fontWeight: "600", marginBottom: 4 },

  infoRow: { flexDirection: "row", justifyContent: "space-between" },
  infoLabel: { color: "#64748B" },

  button: {
    marginTop: 10,
    backgroundColor: "#3B82F6",
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: "center"
  },
  buttonText: { color: "#fff", fontWeight: "600" }
});
