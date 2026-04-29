import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { MapPin, Bus, Phone, Clock, RefreshCw } from "lucide-react";
import { telemetryApi } from "../services/api";
import { socketService } from "../services/socket";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// Stop coordinates for individual pickup points
// All coordinates sourced from OpenStreetMap / GeoNames (WGS84)
// Last verified: April 2026
const stopCoordinates = {
  // ── ORIGIN ─────────────────────────────────────────────
  "University of Chakwal": { lat: 32.935206, lng: 72.861213 },

  // ── ROUTE 1: PINDI ROAD (GT Road / N-5 towards Rawalpindi) ──
  "Dhudial":         { lat: 33.06551847183012, lng: 72.9675609186534 },
  "Mona stop":       { lat: 33.03983645800613, lng: 72.96231576329805},
  "Chaknurang stop": { lat: 33.00350147967575, lng: 72.92415215218695 },
  "Bhekhri stop":    { lat: 32.96501452168419, lng: 72.8735798837328 },
  "Ashraf town":     { lat: 32.9510494862938, lng: 72.86232209461679 },
  "Pindi phattak":   { lat: 32.9449428016363, lng: 72.85763396334849 },

  // ── ROUTE 2: Jehlum Road ROAD (towards Mulhal Mughlan) ──
  "Mulhal Mughlan":   { lat: 33.00165926217707, lng: 73.14866436474296 },
  "Saigolabad":       { lat: 32.89392289650583, lng: 72.9972797207 },
  "Khewal main stop": { lat: 32.89541269522301, lng: 72.96189816370095 },
  "Chattal stop":     { lat: 32.892765746917625, lng: 72.92953072501766},
  "Dab stop":         { lat: 32.90112856621046, lng: 72.88509455427055 },
  "Choa chowk stop":   { lat: 32.9102423231137, lng: 72.87354630957736 },
  "Tatral stop":      { lat: 32.91469064300204, lng: 72.86815322378885 },

  // ── ROUTE 3: Talagang ROAD (towards Balkassar) ──
  "Balkassar":          { lat: 32.94412434575892, lng: 72.64257436800507 },
  "Thoha bhadhur stop": { lat: 32.93755341307508, lng: 72.70129063057341 },
  "Mureed stop":        { lat: 32.92420251935011, lng: 72.75980354615203 },
  "Complex stop":       { lat: 32.92797225384847, lng: 72.80728331862487 },
  "Odharwal stop":      { lat: 32.93136280920896, lng: 72.81759786720168 },
  "15chowk stop":       { lat: 32.932557072341076, lng: 72.84861404345494 },
};

// Route definitions
const routes = [
  {
    id: "pindi",
    color: "#3b82f6",
    label: "Pindi Road (GT Road / N-5)",
    stops: [
      "Dhudial",
      "Mona stop",
      "Chaknurang stop",
      "Bhekhri stop",
      "Ashraf town",
      "Pindi phattak",
      "University of Chakwal",
    ],
  },
  {
    id: "talagang",
    color: "#10b981",
    label: "Talagang / Sohawa Road",
    stops: [
      "Mulhal Mughlan",
      "Saigolabad",
      "Khewal main stop",
      "Chattal stop",
      "Dab stop",
      "Choa chowk stop",
      "Tatral stop",
      "University of Chakwal",
    ],
  },
  {
    id: "jhelum",
    color: "#f59e0b",
    label: "Jhelum Road",
    stops: [
      "Balkassar",
      "Thoha bhadhur stop",
      "Mureed stop",
      "Complex stop",
      "Odharwal stop",
      "15chowk stop",
      "University of Chakwal",
    ],
  },
];

// Load Google Maps script once
let googleMapsLoaded = false;
let googleMapsLoading = false;
const loadCallbacks = [];

function loadGoogleMaps() {
  return new Promise((resolve, reject) => {
    if (googleMapsLoaded && window.google?.maps) {
      resolve();
      return;
    }
    loadCallbacks.push({ resolve, reject });
    if (googleMapsLoading) return;
    googleMapsLoading = true;

    window.__googleMapsInitCallback = () => {
      googleMapsLoaded = true;
      googleMapsLoading = false;
      loadCallbacks.forEach((cb) => cb.resolve());
      loadCallbacks.length = 0;
    };

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry&callback=__googleMapsInitCallback`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      googleMapsLoading = false;
      loadCallbacks.forEach((cb) => cb.reject(new Error("Google Maps failed to load")));
      loadCallbacks.length = 0;
    };
    document.head.appendChild(script);
  });
}

export default function LiveTracking() {
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState("all");
  const [selectedBus, setSelectedBus] = useState(null);

  const mapRef = useRef(null);
  const googleMapRef = useRef(null);
  const markersRef = useRef({});
  const busMarkersRef = useRef({});
  const studentMarkersRef = useRef({});
  const directionsRenderersRef = useRef([]);

  const load = async () => {
    try {
      setError("");
      setLoading(true);
      const data = await telemetryApi.latest();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || "Failed to load live tracking data");
    } finally {
      setLoading(false);
    }
  };

  // Draw routes using Google Directions API
  const drawRoutes = useCallback((map) => {
    const directionsService = new window.google.maps.DirectionsService();

    // Clear old renderers
    directionsRenderersRef.current.forEach((r) => r.setMap(null));
    directionsRenderersRef.current = [];

    routes.forEach((route) => {
      const waypoints = route.stops
        .slice(1, -1)
        .map((stopName) => ({
          location: new window.google.maps.LatLng(
            stopCoordinates[stopName].lat,
            stopCoordinates[stopName].lng
          ),
          stopover: true,
        }));

      const origin = stopCoordinates[route.stops[0]];
      const destination = stopCoordinates[route.stops[route.stops.length - 1]];

      const renderer = new window.google.maps.DirectionsRenderer({
        map,
        suppressMarkers: true, // We draw our own markers
        polylineOptions: {
          strokeColor: route.color,
          strokeWeight: 4,
          strokeOpacity: 0.75,
        },
      });
      directionsRenderersRef.current.push(renderer);

      directionsService.route(
        {
          origin: new window.google.maps.LatLng(origin.lat, origin.lng),
          destination: new window.google.maps.LatLng(destination.lat, destination.lng),
          waypoints,
          travelMode: window.google.maps.TravelMode.DRIVING,
          optimizeWaypoints: false,
        },
        (result, status) => {
          if (status === "OK") {
            renderer.setDirections(result);
          } else {
            // Fallback: draw a straight polyline if Directions fails
            const path = route.stops.map((s) => ({
              lat: stopCoordinates[s].lat,
              lng: stopCoordinates[s].lng,
            }));
            new window.google.maps.Polyline({
              path,
              map,
              strokeColor: route.color,
              strokeWeight: 3,
              strokeOpacity: 0.7,
            });
          }
        }
      );
    });
  }, []);

  // Add stop markers
  const addStopMarkers = useCallback((map) => {
    // Clear old
    Object.values(markersRef.current).forEach((m) => m.setMap(null));
    markersRef.current = {};

    Object.entries(stopCoordinates).forEach(([stopName, coords]) => {
      const isUniversity = stopName === "University of Chakwal";
      const isTerminus =
        stopName === "Dhudial" ||
        stopName === "Balkassar" ||
        stopName === "Mulhal Mughlan";

      let color, scale, label;
      if (isUniversity) {
        color = "#f59e0b";
        scale = 12;
        label = "U";
      } else if (isTerminus) {
        color = "#ef4444";
        scale = 10;
        label = "T";
      } else {
        color = "#10b981";
        scale = 8;
        label = "";
      }

      const marker = new window.google.maps.Marker({
        position: { lat: coords.lat, lng: coords.lng },
        map,
        title: stopName,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale,
          fillColor: color,
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
        },
        label: label
          ? {
              text: label,
              color: "#ffffff",
              fontSize: "10px",
              fontWeight: "bold",
            }
          : undefined,
        zIndex: isUniversity ? 100 : isTerminus ? 80 : 50,
      });

      const infoWindow = new window.google.maps.InfoWindow({
        content: `<div style="font-family:sans-serif;padding:4px 8px;">
          <strong style="font-size:13px;">${stopName}</strong>
          ${isUniversity ? "<br><span style='color:#666;font-size:11px;'>Main Campus</span>" : ""}
          ${isTerminus ? "<br><span style='color:#666;font-size:11px;'>Route Terminus</span>" : ""}
        </div>`,
      });

      marker.addListener("click", () => {
        infoWindow.open(map, marker);
      });

      markersRef.current[stopName] = marker;
    });
  }, []);

  // Initialize Google Map
  useEffect(() => {
    loadGoogleMaps()
      .then(() => {
        if (!mapRef.current) return;

        const map = new window.google.maps.Map(mapRef.current, {
          center: { lat: 32.935206, lng: 72.861213 },
          zoom: 12,
          mapTypeId: "roadmap",
          styles: [
            { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
          ],
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
        });

        googleMapRef.current = map;
        drawRoutes(map);
        addStopMarkers(map);
        setMapLoading(false);
      })
      .catch((err) => {
        setError("Failed to load Google Maps: " + err.message);
        setMapLoading(false);
      });

    return () => {
      directionsRenderersRef.current.forEach((r) => r.setMap(null));
      Object.values(markersRef.current).forEach((m) => m.setMap(null));
      Object.values(busMarkersRef.current).forEach((m) => m.setMap(null));
      Object.values(studentMarkersRef.current).forEach((m) => m.setMap(null));
    };
  }, [drawRoutes, addStopMarkers]);

  // Draw/update bus markers on map
  const updateBusMarkers = useCallback(
    (buses) => {
      const map = googleMapRef.current;
      if (!map || !window.google?.maps) return;

      const activeIds = new Set(buses.map((b) => b.id));

      // Remove stale
      Object.keys(busMarkersRef.current).forEach((id) => {
        if (!activeIds.has(id)) {
          busMarkersRef.current[id].setMap(null);
          delete busMarkersRef.current[id];
        }
      });

      buses
        .filter((b) => b.location !== "Unknown")
        .forEach((bus) => {
          const [lat, lng] = bus.location
            .split(",")
            .map((n) => Number(n.trim()));
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

          const isDelayed = bus.status === "delayed";
          const busNum = bus.number.split("-")[1] || "B";

          if (busMarkersRef.current[bus.id]) {
            busMarkersRef.current[bus.id].setPosition({ lat, lng });
          } else {
            const marker = new window.google.maps.Marker({
              position: { lat, lng },
              map,
              title: `${bus.number} — ${bus.route}`,
              icon: {
                url:
                  "data:image/svg+xml;charset=UTF-8," +
                  encodeURIComponent(`
                  <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
                    <path d="M18 0 C8 0 0 8 0 18 C0 32 18 44 18 44 C18 44 36 32 36 18 C36 8 28 0 18 0Z"
                      fill="${isDelayed ? "#ef4444" : "#0891b2"}" stroke="white" stroke-width="2"/>
                    <text x="18" y="21" text-anchor="middle" dominant-baseline="central"
                      font-family="sans-serif" font-size="12" font-weight="bold" fill="white">${busNum}</text>
                  </svg>`),
                scaledSize: new window.google.maps.Size(36, 44),
                anchor: new window.google.maps.Point(18, 44),
              },
              zIndex: 200,
            });

            const infoWindow = new window.google.maps.InfoWindow({
              content: `<div style="font-family:sans-serif;padding:4px 8px;min-width:140px;">
                <strong>${bus.number}</strong><br/>
                <span style="color:#666;font-size:12px;">${bus.route}</span><br/>
                <span style="color:#666;font-size:12px;">Driver: ${bus.driver}</span>
              </div>`,
            });
            marker.addListener("click", () => infoWindow.open(map, marker));
            busMarkersRef.current[bus.id] = marker;
          }
        });
    },
    []
  );

  // Draw/update student markers on map
  const updateStudentMarkers = useCallback(
    (studentList) => {
      const map = googleMapRef.current;
      if (!map || !window.google?.maps) return;

      const activeIds = new Set(studentList.map((s) => s.id));

      // Remove stale
      Object.keys(studentMarkersRef.current).forEach((id) => {
        if (!activeIds.has(id)) {
          studentMarkersRef.current[id].setMap(null);
          delete studentMarkersRef.current[id];
        }
      });

      studentList.forEach((student) => {
        if (!student.lat || !student.lng) return;

        if (studentMarkersRef.current[student.id]) {
          studentMarkersRef.current[student.id].setPosition({ lat: student.lat, lng: student.lng });
        } else {
          const marker = new window.google.maps.Marker({
            position: { lat: student.lat, lng: student.lng },
            map,
            title: `${student.name} (${student.rollNo})`,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 6,
              fillColor: "#8b5cf6",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2,
            },
            zIndex: 150,
          });

          const infoWindow = new window.google.maps.InfoWindow({
            content: `<div style="font-family:sans-serif;padding:4px 8px;">
              <strong style="font-size:13px;">${student.name}</strong><br/>
              <span style="color:#666;font-size:12px;">Roll No: ${student.rollNo}</span><br/>
              <span style="color:#666;font-size:12px;">Code: ${student.code}</span>
            </div>`,
          });
          marker.addListener("click", () => infoWindow.open(map, marker));
          studentMarkersRef.current[student.id] = marker;
        }
      });
    },
    []
  );

  // Initial load
  useEffect(() => {
    load();
  }, []);

  // Real-time socket updates
  useEffect(() => {
    socketService.onBusLocation((data) => {
      setItems((prev) => {
        const exists = prev.find((item) => item.bus?._id === data.busId);
        if (exists) {
          return prev.map((item) =>
            item.bus?._id === data.busId
              ? {
                  ...item,
                  telemetry: {
                    ...item.telemetry,
                    location: { type: "Point", coordinates: [data.lng, data.lat] },
                    recordedAt: new Date(data.timestamp),
                    speedKph: data.speed,
                  },
                }
              : item
          );
        }
        return prev;
      });
    });

    socketService.onBusUpdated((data) => {
      setItems((prev) =>
        prev.map((item) =>
          item.bus?._id === data._id
            ? { ...item, bus: { ...item.bus, ...data } }
            : item
        )
      );
    });

    // Listen for bus removal when trip ends
    socketService.on('bus:removed', (data) => {
      console.log('[LiveTracking] Bus removed:', data.busId);
      setItems((prev) => prev.filter((item) => item.bus?._id !== data.busId));
    });

    socketService.on('assignment:deleted', (data) => {
      console.log('[LiveTracking] Assignment deleted:', data._id);
      // Reload to get updated list of buses
      load();
    });

    socketService.on('assignment:created', (data) => {
      console.log('[LiveTracking] Assignment created:', data._id);
      // Reload to get updated list of buses
      load();
    });

    socketService.on('student:location', (data) => {
      setStudents((prev) => {
        const exists = prev.find((s) => s.id === data.studentId);
        if (exists) {
          return prev.map((s) =>
            s.id === data.studentId
              ? { ...s, lat: data.lat, lng: data.lng }
              : s
          );
        }
        return [...prev, {
          id: data.studentId,
          name: data.name || 'Student',
          rollNo: data.rollNo || 'N/A',
          code: data.code || 'N/A',
          lat: data.lat,
          lng: data.lng,
        }];
      });
    });

    return () => {
      socketService.off("bus:location");
      socketService.off("bus:updated");
      socketService.off("bus:removed");
      socketService.off("student:location");
      socketService.off("assignment:deleted");
      socketService.off("assignment:created");
    };
  }, []);

  const activeBuses = useMemo(() => {
    if (items.length === 0) {
      return [
        {
          id: "mock-bus-1",
          number: "BUS-001",
          route: "Dhudial",
          driver: "Ahmed Khan",
          phone: "+92-345-1234567",
          location: "32.9351, 72.8614",
          eta: new Date().toLocaleTimeString(),
          passengers: "12",
          status: "on-route",
        },
        {
          id: "mock-bus-2",
          number: "BUS-002",
          route: "Balkassar",
          driver: "Muhammad Ali",
          phone: "+92-300-9876543",
          location: "32.9250, 72.8400",
          eta: new Date().toLocaleTimeString(),
          passengers: "8",
          status: "on-route",
        },
        {
          id: "mock-bus-3",
          number: "BUS-003",
          route: "Mulhal Mughlan",
          driver: "Sara Ahmed",
          phone: "+92-321-5555555",
          location: "32.9100, 72.8200",
          eta: new Date().toLocaleTimeString(),
          passengers: "15",
          status: "delayed",
        },
      ];
    }

    return items.map((it) => {
      const bus = it?.bus;
      const telemetry = it?.telemetry;
      const assignment = it?.assignment;
      const coords = telemetry?.location?.coordinates;
      const lat = Array.isArray(coords) && coords.length === 2 ? coords[1] : null;
      const lng = Array.isArray(coords) && coords.length === 2 ? coords[0] : null;

      return {
        id: bus?._id,
        number: bus?.code || "-",
        route: assignment?.routeId?.name || "-",
        driver: assignment?.driverId?.name || "-",
        phone: assignment?.driverId?.phone || "",
        location:
          lat != null && lng != null
            ? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
            : "Unknown",
        eta: telemetry?.recordedAt
          ? new Date(telemetry.recordedAt).toLocaleTimeString()
          : "-",
        passengers: "-",
        status: "on-route",
      };
    });
  }, [items]);

  // Sync bus markers whenever activeBuses changes
  useEffect(() => {
    updateBusMarkers(activeBuses);
  }, [activeBuses, updateBusMarkers]);

  // Sync student markers whenever students state changes
  useEffect(() => {
    updateStudentMarkers(students);
  }, [students, updateStudentMarkers]);

  const delayedCount = useMemo(
    () => activeBuses.filter((b) => b.status === "delayed").length,
    [activeBuses]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-slate-900">Live Bus Tracking</h1>
        <p className="text-slate-600 mt-1">
          Real-time location monitoring for all active buses
        </p>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">
          {error}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-[#f59e0b] border-2 border-white shadow" />
          University (origin)
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-[#ef4444] border-2 border-white shadow" />
          Terminus stops
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-[#10b981] border-2 border-white shadow" />
          Pickup stops
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-4 h-1 bg-[#3b82f6] rounded" />
          Pindi Road
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-4 h-1 bg-[#f59e0b] rounded" />
          Talagang Road
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-4 h-1 bg-[#10b981] rounded" />
          Jhelum Road
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Google Map */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-[600px] bg-slate-100 relative">
            <div ref={mapRef} style={{ width: "100%", height: "100%" }} />

            {mapLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
                <div className="text-center text-slate-500">
                  <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-sm">Loading Google Maps…</p>
                </div>
              </div>
            )}

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 z-10">
              <button
                onClick={load}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-sm disabled:opacity-50 shadow-lg"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
              <div className="p-2 bg-white rounded-lg text-sm border border-slate-200 shadow-lg">
                Active: {activeBuses.length}
              </div>
              <div className="p-2 bg-white rounded-lg text-sm border border-slate-200 shadow-lg">
                Delayed: {delayedCount}
              </div>
            </div>
          </div>
        </div>

        {/* Active Bus List */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-slate-900 mb-4">Active Buses</h3>

          {loading && <p className="text-slate-600">Loading buses…</p>}

          <div className="space-y-3 max-h-[550px] overflow-y-auto">
            {activeBuses.map((bus) => (
              <div
                key={bus.id}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer hover:shadow-md ${
                  bus.status === "delayed"
                    ? "border-red-200 bg-red-50"
                    : "border-slate-200 hover:border-cyan-400"
                }`}
                onClick={() => {
                  // Pan map to bus location on click
                  if (bus.location !== "Unknown" && googleMapRef.current) {
                    const [lat, lng] = bus.location
                      .split(",")
                      .map((n) => Number(n.trim()));
                    if (Number.isFinite(lat) && Number.isFinite(lng)) {
                      googleMapRef.current.panTo({ lat, lng });
                      googleMapRef.current.setZoom(14);
                    }
                  }
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        bus.status === "delayed"
                          ? "bg-red-500"
                          : "bg-gradient-to-br from-cyan-500 to-blue-600"
                      }`}
                    >
                      <Bus className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-slate-900">{bus.number}</p>
                      <p className="text-slate-600 text-xs">{bus.route}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      bus.status === "delayed"
                        ? "bg-red-200 text-red-900"
                        : "bg-green-200 text-green-900"
                    }`}
                  >
                    {bus.status}
                  </span>
                </div>

                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-700">{bus.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-700">ETA: {bus.eta}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-slate-600">
                      Passengers: {bus.passengers}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <p className="text-xs text-slate-600 mb-1">
                    Driver: {bus.driver}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      bus.phone && window.open(`tel:${bus.phone}`);
                    }}
                    disabled={!bus.phone}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm disabled:opacity-50"
                  >
                    <Phone className="w-4 h-4" />
                    Contact Driver
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}