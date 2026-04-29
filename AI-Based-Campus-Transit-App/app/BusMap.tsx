import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { socketService } from '../services/api/socket';
import { SERVER_BASE_URL } from '../services/api/networkConfig';

// Google Maps API key
const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';

interface Bus {
  id: string;
  number: string;
  route: string;
  driver: string;
  phone: string;
  location: string;
  eta: string;
  passengers: string;
  status: string;
  lat?: number;
  lng?: number;
}

interface Student {
  id: string;
  name: string;
  code: string;
  rollNo: string;
  routeId: string;
  lat: number | null;
  lng: number | null;
  lastLocationUpdatedAt: Date | null;
}

// Stop coordinates for individual pickup points
// All coordinates sourced from OpenStreetMap / GeoNames (WGS84)
// Last verified: April 2026
const stopCoordinates: { [key: string]: { lat: number; lng: number } } = {
  // ── ORIGIN ──────────────────────────────────────────────────
  'University of Chakwal': { lat: 32.935206, lng: 72.861213 },

  // ── ROUTE 1: PINDI ROAD (GT Road / N-5 towards Rawalpindi) ──
  'Dhudial':         { lat: 33.06551847183012, lng: 72.9675609186534 },
  'Mona stop':       { lat: 33.03443555657645, lng: 72.965196498138 },
  'Chaknurang stop': { lat: 33.00350147967575, lng: 72.92415215218695 },
  'Bhekhri stop':    { lat: 32.96501452168419, lng: 72.8735798837328 },
  'Ashraf town':     { lat: 32.9510494862938, lng: 72.86232209461679 },
  'Pindi phattak':   { lat: 32.9449428016363, lng: 72.85763396334849 },

  // ── ROUTE 2: TALAGANG / SOHAWA ROAD (towards Mulhal Mughlan) ──
  'Mulhal Mughlan':   { lat: 33.00165926217707, lng: 73.14866436474296 },
  'Khewal main stop': { lat: 32.89541269522301, lng: 72.96189816370095 },
  'Chattal stop':     { lat: 32.892765746917625, lng: 72.92953072501766 },
  'Dab stop':         { lat: 32.90112856621046, lng: 72.88509455427055 },
  'Choa chowk stop':  { lat: 32.9102423231137, lng: 72.87354630957736 },
  'Tatral stop':      { lat: 32.91469064300204, lng: 72.86815322378885 },

  // ── ROUTE 3: JHELUM ROAD (towards Balkassar) ──
  'Balkassar':          { lat: 32.94412434575892, lng: 72.64257436800507 },
  'Thoha bhadhur stop': { lat: 32.94425504035736, lng: 72.70258906338405 },
  'Mureed stop':        { lat: 32.92420251935011, lng: 72.75980354615203 },
  'Complex stop':       { lat: 32.92797225384847, lng: 72.80728331862487 },
  'Odharwal stop':      { lat: 32.93136280920896, lng: 72.81759786720168 },
  '15chowk stop':       { lat: 32.932557072341076, lng: 72.84861404345494 },
};

// Route definitions with colours
const routeDefinitions = [
  {
    id: 'pindi',
    color: '#3b82f6',
    stops: [
      'Dhudial',
      'Mona stop', 'Chaknurang stop', 'Bhekhri stop',
      'Ashraf town', 'Pindi phattak',
      'University of Chakwal',
    ],
  },
  {
    id: 'talagang',
    color: '#10b981',
    stops: [
      'Mulhal Mughlan',
      'Khewal main stop', 'Chattal stop', 'Dab stop',
      'Choa chowk stop', 'Tatral stop',
      'University of Chakwal',
    ],
  },
  {
    id: 'jhelum',
    color: '#f59e0b',
    stops: [
      'Balkassar',
      'Thoha bhadhur stop', 'Mureed stop',
      'Complex stop', 'Odharwal stop', '15chowk stop',
      'University of Chakwal',
    ],
  },
];

export default function BusMap({ height = 300, routeId }: { height?: number; routeId?: string }) {
  const [loading, setLoading] = useState(true);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Log API key on mount
  useEffect(() => {
    console.log('[BusMap] Google Maps API Key:', GOOGLE_MAPS_API_KEY ? 'Present' : 'Missing');
    console.log('[BusMap] Route ID:', routeId);
  }, [routeId]);

  useEffect(() => {
    // Fetch active buses on load
    const fetchActiveBuses = async () => {
      try {
        console.log('[BusMap] Fetching active buses...');
        const response = await fetch(`${SERVER_BASE_URL}/api/mobile/active-buses`);
        const data = await response.json();
        console.log('[BusMap] Active buses response:', data);
        if (data.success) {
          console.log('[BusMap] Setting buses:', data.buses);
          setBuses(data.buses);
        } else {
          console.error('[BusMap] API returned success=false');
        }
      } catch (err) {
        console.error('[BusMap] Error fetching active buses:', err);
      } finally {
        setLoading(false);
      }
    };

    // Fetch active students for the route if routeId is provided
    const fetchActiveStudents = async () => {
      if (!routeId) {
        console.log('[BusMap] No routeId provided, skipping student fetch');
        return;
      }
      try {
        console.log('[BusMap] Fetching active students for route:', routeId);
        const response = await fetch(`${SERVER_BASE_URL}/api/mobile/active-students/${routeId}`);
        const data = await response.json();
        console.log('[BusMap] Active students response:', data);
        if (data.success) {
          console.log('[BusMap] Raw students data:', data.students);
          console.log('[BusMap] Students with location:', data.students.filter((s: any) => s.lat && s.lng));
          setStudents(data.students);
        } else {
          console.error('[BusMap] API returned success=false for students');
        }
      } catch (err) {
        console.error('[BusMap] Error fetching active students:', err);
      }
    };

    fetchActiveBuses();
    fetchActiveStudents();

    // Listen for location updates
    socketService.onBusLocation((data: any) => {
      console.log('[BusMap] Received bus location update:', data);
      console.log('[BusMap] Current buses count:', buses.length);
      setBuses((prev) => {
        const existingIndex = prev.findIndex((bus) => bus.id === data.busId);
        if (existingIndex >= 0) {
          // Update existing bus
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            lat: data.lat,
            lng: data.lng,
            location: `${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}`,
          };
          console.log('[BusMap] Updated bus location:', updated[existingIndex]);
          return updated;
        } else {
          // Add new bus (if it's an active trip) - fetch full details
          console.log('[BusMap] New bus detected, fetching details:', data.busId);
          fetch(`${SERVER_BASE_URL}/api/mobile/active-buses`)
            .then(res => res.json())
            .then(response => {
              if (response.success) {
                const busDetails = response.buses.find((b: any) => b.id === data.busId);
                if (busDetails) {
                  console.log('[BusMap] Found bus details, updating:', busDetails);
                  setBuses((prev) => {
                    return prev.map((bus) => {
                      if (bus.id === data.busId) {
                        return {
                          ...busDetails,
                          lat: data.lat,
                          lng: data.lng,
                          location: `${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}`,
                        };
                      }
                      return bus;
                    });
                  });
                }
              }
            })
            .catch(err => console.error('[BusMap] Error fetching bus details:', err));
          // Add temporarily with basic info
          return [...prev, {
            id: data.busId,
            number: 'Loading...',
            route: 'Loading...',
            driver: 'Loading...',
            phone: 'N/A',
            location: `${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}`,
            eta: new Date().toLocaleTimeString(),
            passengers: '0',
            status: 'on-route',
            lat: data.lat,
            lng: data.lng,
          }];
        }
      });
    });

    // Listen for bus removal when trip ends
    socketService.on('bus:removed', (data: any) => {
      console.log('[BusMap] Bus removed:', data.busId);
      setBuses((prev) => prev.filter((bus) => bus.id !== data.busId));
    });

    // Listen for assignment changes to reload active buses
    socketService.on('assignment:created', (data: any) => {
      console.log('[BusMap] Assignment created, reloading buses');
      fetchActiveBuses();
    });

    socketService.on('assignment:deleted', (data: any) => {
      console.log('[BusMap] Assignment deleted, reloading buses');
      fetchActiveBuses();
    });

    // Listen for student location updates
    socketService.on('student:location', (data: any) => {
      console.log('[BusMap] Received student location update:', data);
      setStudents((prev) => {
        const existingIndex = prev.findIndex((s) => s.id === data.studentId);
        if (existingIndex >= 0) {
          // Update existing student
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            lat: data.lat,
            lng: data.lng,
            lastLocationUpdatedAt: new Date(),
          };
          return updated;
        } else {
          // Add new student - fetch details
          console.log('[BusMap] New student detected, fetching details:', data.studentId);
          if (routeId) {
            fetch(`${SERVER_BASE_URL}/api/mobile/active-students/${routeId}`)
              .then(res => res.json())
              .then(response => {
                if (response.success) {
                  const studentDetails = response.students.find((s: any) => s.id === data.studentId);
                  if (studentDetails) {
                    console.log('[BusMap] Found student details:', studentDetails);
                    setStudents((prev) => {
                      const existingIndex = prev.findIndex((s) => s.id === data.studentId);
                      if (existingIndex >= 0) return prev;
                      return [...prev, {
                        ...studentDetails,
                        lat: data.lat,
                        lng: data.lng,
                      }];
                    });
                  }
                }
              })
              .catch(err => console.error('[BusMap] Error fetching student details:', err));
          }
          // Add temporarily with basic info
          return [...prev, {
            id: data.studentId,
            name: 'Loading...',
            rollNo: 'Loading...',
            code: 'Loading...',
            routeId: routeId || '',
            lastLocationUpdatedAt: new Date(),
            lat: data.lat,
            lng: data.lng,
          }];
        }
      });
    });

    return () => {
      socketService.off('bus:location');
      socketService.off('student:location');
      socketService.off('bus:removed');
      socketService.off('assignment:created');
      socketService.off('assignment:deleted');
    };
  }, [routeId]);

  const activeCount = buses.filter((b) => b.status === 'on-route').length;
  const delayedCount = buses.filter((b) => b.status === 'delayed').length;

  // Build JSON strings for injection into the HTML
  const stopsJSON = JSON.stringify(stopCoordinates);
  const routesJSON = JSON.stringify(routeDefinitions);
  const busesJSON = JSON.stringify(
    buses.filter((b) => b.lat != null && b.lng != null)
  );
  const studentsJSON = JSON.stringify(
    students.filter((s) => s.lat != null && s.lng != null)
  );

  const generateMapHTML = useCallback(() => {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body, html { height: 100%; width: 100%; overflow: hidden; }
    #map { height: 100%; width: 100%; }
    #error-overlay {
      display: none;
      position: absolute;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(239,68,68,0.9);
      color: white;
      padding: 6px 14px;
      border-radius: 8px;
      font-size: 12px;
      font-family: sans-serif;
      z-index: 9999;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="error-overlay"></div>

  <script>
    // Data injected from React Native
    var STOP_COORDS   = ${stopsJSON};
    var ROUTE_DEFS    = ${routesJSON};
    var ACTIVE_BUSES  = ${busesJSON};
    var ACTIVE_STUDENTS = ${studentsJSON};
    var API_KEY       = "${GOOGLE_MAPS_API_KEY}";

    var map;
    var directionsService;
    var busMarkers = {};
    var stopMarkers = {};
    var studentMarkers = {};

    function showError(msg) {
      var el = document.getElementById('error-overlay');
      el.textContent = msg;
      el.style.display = 'block';
    }

    function initMap() {
      map = new google.maps.Map(document.getElementById('map'), {
        center: { lat: 32.9351, lng: 72.8614 },
        zoom: 12,
        mapTypeId: 'roadmap',
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        gestureHandling: 'greedy',
        styles: [
          { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
          { featureType: 'transit', stylers: [{ visibility: 'off' }] }
        ]
      });

      directionsService = new google.maps.DirectionsService();

      drawRoutes();
      addStopMarkers();
      addBusMarkers(ACTIVE_BUSES);
      addStudentMarkers(ACTIVE_STUDENTS);

      // Post stats back to React Native
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'stats',
          active: ACTIVE_BUSES.filter(function(b){ return b.status === 'on-route'; }).length,
          delayed: ACTIVE_BUSES.filter(function(b){ return b.status === 'delayed'; }).length
        }));
      }
    }

    function drawRoutes() {
      ROUTE_DEFS.forEach(function(route) {
        var stops = route.stops;
        var waypoints = stops.slice(1, stops.length - 1).map(function(name) {
          return {
            location: new google.maps.LatLng(STOP_COORDS[name].lat, STOP_COORDS[name].lng),
            stopover: true
          };
        });

        var origin      = STOP_COORDS[stops[0]];
        var destination = STOP_COORDS[stops[stops.length - 1]];

        var renderer = new google.maps.DirectionsRenderer({
          map: map,
          suppressMarkers: true,
          polylineOptions: {
            strokeColor:   route.color,
            strokeWeight:  4,
            strokeOpacity: 0.8
          }
        });

        directionsService.route({
          origin:           new google.maps.LatLng(origin.lat, origin.lng),
          destination:      new google.maps.LatLng(destination.lat, destination.lng),
          waypoints:        waypoints,
          travelMode:       google.maps.TravelMode.DRIVING,
          optimizeWaypoints: false
        }, function(result, status) {
          if (status === 'OK') {
            renderer.setDirections(result);
          } else {
            // Fallback polyline through stop coordinates
            var path = stops.map(function(name) {
              return { lat: STOP_COORDS[name].lat, lng: STOP_COORDS[name].lng };
            });
            new google.maps.Polyline({
              path: path,
              map: map,
              strokeColor:   route.color,
              strokeWeight:  3,
              strokeOpacity: 0.7
            });
          }
        });
      });
    }

    function addStopMarkers() {
      Object.keys(STOP_COORDS).forEach(function(name) {
        var coords     = STOP_COORDS[name];
        var isUni      = name === 'University of Chakwal';
        var isTerminus = ['Dhudial', 'Balkassar', 'Mulhal Mughlan'].indexOf(name) !== -1;

        var color  = isUni ? '#f59e0b' : isTerminus ? '#ef4444' : '#10b981';
        var scale  = isUni ? 11 : isTerminus ? 9 : 7;
        var labelTxt = isUni ? 'U' : isTerminus ? 'T' : '';

        var markerOpts = {
          position: { lat: coords.lat, lng: coords.lng },
          map: map,
          title: name,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: scale,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2
          },
          zIndex: isUni ? 100 : isTerminus ? 80 : 50
        };

        if (labelTxt) {
          markerOpts.label = {
            text:       labelTxt,
            color:      '#ffffff',
            fontSize:   '9px',
            fontWeight: 'bold'
          };
        }

        var marker = new google.maps.Marker(markerOpts);

        var infoWindow = new google.maps.InfoWindow({
          content: '<div style="font-family:sans-serif;padding:4px 8px;">'
            + '<strong style="font-size:13px;">' + name + '</strong>'
            + (isUni ? '<br><span style="color:#666;font-size:11px;">Main Campus</span>' : '')
            + (isTerminus ? '<br><span style="color:#666;font-size:11px;">Route Terminus</span>' : '')
            + '</div>'
        });

        marker.addListener('click', function() {
          infoWindow.open(map, marker);
        });

        stopMarkers[name] = marker;
      });
    }

    function createBusSVG(number, isDelayed) {
      var color  = isDelayed ? '#ef4444' : '#0891b2';
      var label  = number.split('-')[1] || 'B';
      return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">'
        + '<path d="M18 0 C8 0 0 8 0 18 C0 32 18 44 18 44 C18 44 36 32 36 18 C36 8 28 0 18 0Z"'
        + ' fill="' + color + '" stroke="white" stroke-width="2"/>'
        + '<text x="18" y="21" text-anchor="middle" dominant-baseline="central"'
        + ' font-family="sans-serif" font-size="12" font-weight="bold" fill="white">' + label + '</text>'
        + '</svg>'
      );
    }

    function addBusMarkers(busList) {
      console.log('[Map] addBusMarkers called with', busList.length, 'buses');
      busList.forEach(function(bus) {
        console.log('[Map] Creating marker for bus:', bus.id, bus.number, 'at', bus.lat, bus.lng);
        var isDelayed = bus.status === 'delayed';
        var iconUrl = createBusSVG(bus.number, isDelayed);

        var marker = new google.maps.Marker({
          position: { lat: bus.lat, lng: bus.lng },
          map: map,
          title: bus.number + ' - ' + bus.route,
          icon: {
            url: iconUrl,
            scaledSize: new google.maps.Size(32, 32),
            anchor: new google.maps.Point(16, 16)
          },
          zIndex: 60
        });
        console.log('[Map] Marker created for bus:', bus.id);

        var infoWindow = new google.maps.InfoWindow({
          content: '<div style="font-family:sans-serif;padding:4px 8px;">'
            + '<strong style="font-size:13px;">' + bus.number + '</strong>'
            + '<br><span style="color:#666;font-size:12px;">Route: ' + bus.route + '</span>'
            + '<br><span style="color:#666;font-size:12px;">Driver: ' + bus.driver + '</span>'
            + '</div>'
        });

        marker.addListener('click', function() {
          infoWindow.open(map, marker);
        });

        busMarkers[bus.id] = marker;
      });
    }

    function addStudentMarkers(studentList) {
      console.log('[Map] addStudentMarkers called with', studentList.length, 'students');
      studentList.forEach(function(student) {
        console.log('[Map] Creating marker for student:', student.id, student.name, 'at', student.lat, student.lng);
        var marker = new google.maps.Marker({
          position: { lat: student.lat, lng: student.lng },
          map: map,
          title: student.name + ' (' + student.rollNo + ')',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 6,
            fillColor: '#8b5cf6',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2
          },
          zIndex: 40
        });
        console.log('[Map] Student marker created:', student.id);

        var infoWindow = new google.maps.InfoWindow({
          content: '<div style="font-family:sans-serif;padding:4px 8px;">'
            + '<strong style="font-size:13px;">' + student.name + '</strong>'
            + '<br><span style="color:#666;font-size:12px;">Roll No: ' + student.rollNo + '</span>'
            + '<br><span style="color:#666;font-size:12px;">Code: ' + student.code + '</span>'
            + '</div>'
        });

        marker.addListener('click', function() {
          infoWindow.open(map, marker);
        });

        studentMarkers[student.id] = marker;
      });
    }

    // Handle location updates posted from React Native
    window.updateBusLocation = function(data) {
      var bus = JSON.parse(data);
      if (busMarkers[bus.id]) {
        busMarkers[bus.id].setPosition({ lat: bus.lat, lng: bus.lng });
      }
    };
  </script>

  <!-- Load Google Maps with callback -->
  <script
    src="https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry&callback=initMap"
    async defer
    onerror="showError('Google Maps failed to load')">
  </script>
</body>
</html>`;
  }, [buses, students]);

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        style={styles.map}
        source={{ html: generateMapHTML() }}
        onLoad={() => {
          console.log('[BusMap] WebView loaded');
          setLoading(false);
        }}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error('[BusMap] WebView error:', nativeEvent);
          setLoading(false);
        }}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error('[BusMap] HTTP error:', nativeEvent);
        }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={false}
        allowsInlineMediaPlayback={true}
        mixedContentMode="always"
        onMessage={(event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            console.log('[BusMap] WebView message:', msg);
            if (msg.type === 'stats') {
              // Stats handled via state
            }
          } catch (err) {
            console.error('[BusMap] Error parsing message:', err);
          }
        }}
      />

      <View style={styles.statsOverlay}>
        <View style={styles.statItem}>
          <Ionicons name="bus" size={16} color="#2563eb" />
          <Text style={styles.statText}>
            Active: {buses.filter((b) => b.status === 'on-route').length}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="time" size={16} color="#ef4444" />
          <Text style={styles.statText}>
            Delayed: {buses.filter((b) => b.status === 'delayed').length}
          </Text>
        </View>
      </View>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading map…</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 16,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  statsOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#64748b',
  },
});