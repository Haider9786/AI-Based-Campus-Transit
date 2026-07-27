const DriverAttendance = require('../models/DriverAttendance');
const RouteAssignment = require('../models/RouteAssignment');
const Student = require('../models/Student');
const { normalizeStopName } = require('../config/khewalStops');

const STOP_COORDINATES = {
  'University of Chakwal': { lat: 32.935206, lng: 72.861213 },
  Dhudial: { lat: 33.06551847183012, lng: 72.9675609186534 },
  'Mona stop': { lat: 33.03443555657645, lng: 72.965196498138 },
  'Chaknurang stop': { lat: 33.00350147967575, lng: 72.92415215218695 },
  'Bhekhri stop': { lat: 32.96501452168419, lng: 72.8735798837328 },
  'Ashraf town': { lat: 32.9510494862938, lng: 72.86232209461679 },
  'Pindi phattak': { lat: 32.9449428016363, lng: 72.85763396334849 },
  'Mulhal Mughlan': { lat: 33.00165926217707, lng: 73.14866436474296 },
  'Khewal main stop': { lat: 32.89541269522301, lng: 72.96189816370095 },
  'Khewal (A)': { lat: 32.89276222222222, lng: 72.9512 },
  'Khewal (B)': { lat: 32.89713888888889, lng: 72.96813888888889 },
  'Chattal stop': { lat: 32.892765746917625, lng: 72.92953072501766 },
  'Dab stop': { lat: 32.90112856621046, lng: 72.88509455427055 },
  'Choa chowk stop': { lat: 32.9102423231137, lng: 72.87354630957736 },
  'Tatral stop': { lat: 32.91469064300204, lng: 72.86815322378885 },
  Balkassar: { lat: 32.94412434575892, lng: 72.64257436800507 },
  'Thoha bhadhur stop': { lat: 32.94425504035736, lng: 72.70258906338405 },
  'Mureed stop': { lat: 32.92420251935011, lng: 72.75980354615203 },
  'Complex stop': { lat: 32.92797225384847, lng: 72.80728331862487 },
  'Odharwal stop': { lat: 32.93136280920896, lng: 72.81759786720168 },
  '15chowk stop': { lat: 32.932557072341076, lng: 72.84861404345494 },
};

function getTodayBounds() {
  const today = new Date();
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0));
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1, 0, 0, 0));
  return { start, end };
}

function getLocalTodayStart() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function isSameDay(a, b) {
  const left = new Date(a);
  const right = new Date(b);
  left.setHours(0, 0, 0, 0);
  right.setHours(0, 0, 0, 0);
  return left.getTime() === right.getTime();
}

function isStudentActiveForToday(student) {
  if (!student?.paymentVerified || student.status !== 'active') {
    return false;
  }

  const schedule = student.schedule || [];
  if (schedule.length === 0) {
    return true;
  }

  const today = getLocalTodayStart();

  const todaySchedule = schedule.find((entry) => entry?.date && isSameDay(entry.date, today));
  if (!todaySchedule) {
    return true;
  }

  return todaySchedule.active === true;
}

function resolveStopCoordinates(stopName) {
  if (!stopName) return null;
  const normalized = normalizeStopName(String(stopName).trim());
  const direct = STOP_COORDINATES[normalized] || STOP_COORDINATES[stopName];
  if (direct) return direct;

  const lower = normalized.toLowerCase();
  const match = Object.entries(STOP_COORDINATES).find(
    ([name]) => name.toLowerCase() === lower
  );
  return match ? match[1] : null;
}

function resolveStudentCoordinates(student) {
  if (student.lastLocation?.coordinates?.length === 2) {
    return {
      lat: student.lastLocation.coordinates[1],
      lng: student.lastLocation.coordinates[0],
      source: 'gps',
    };
  }

  const stopCoords =
    resolveStopCoordinates(student.pickupStop) ||
    resolveStopCoordinates(student.stop);

  if (stopCoords) {
    return {
      lat: stopCoords.lat,
      lng: stopCoords.lng,
      source: 'stop',
    };
  }

  return null;
}

async function getDriversOnActiveShift() {
  const { start, end } = getTodayBounds();

  const attendanceRecords = await DriverAttendance.find({
    attendanceDate: { $gte: start, $lt: end },
    tripStartAt: { $ne: null },
    $or: [{ tripEndAt: null }, { tripEndAt: { $exists: false } }],
  }).select('driverId tripStartAt');

  return attendanceRecords.map((record) => record.driverId.toString());
}

async function getActiveMapBuses() {
  const activeDriverIds = await getDriversOnActiveShift();
  if (activeDriverIds.length === 0) {
    return [];
  }

  const now = new Date();
  const assignments = await RouteAssignment.find({
    driverId: { $in: activeDriverIds },
    effectiveFrom: { $lte: now },
    $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
  })
    .populate('routeId', 'name code')
    .populate('busId', 'code numberPlate lastLocation')
    .populate('driverId', 'name phone isTracking')
    .sort({ effectiveFrom: -1 });

  const buses = [];
  const seenBusIds = new Set();

  for (const assignment of assignments) {
    if (!assignment.busId || !assignment.routeId) continue;

    const busId = assignment.busId._id.toString();
    if (seenBusIds.has(busId)) continue;
    seenBusIds.add(busId);

    const coords = assignment.busId.lastLocation?.coordinates;
    let lat = Array.isArray(coords) && coords.length === 2 ? coords[1] : null;
    let lng = Array.isArray(coords) && coords.length === 2 ? coords[0] : null;
    let locationSource = 'gps';

    if (lat == null || lng == null) {
      lat = STOP_COORDINATES['University of Chakwal'].lat;
      lng = STOP_COORDINATES['University of Chakwal'].lng;
      locationSource = 'pending-gps';
    }

    buses.push({
      id: busId,
      number: assignment.busId.code,
      route: assignment.routeId.name,
      driver: assignment.driverId?.name || 'Unknown',
      phone: assignment.driverId?.phone || 'N/A',
      location: `${lat}, ${lng}`,
      eta: new Date().toLocaleTimeString(),
      passengers: '0',
      status: 'on-route',
      lat,
      lng,
      isTracking: !!assignment.driverId?.isTracking,
      driverId: assignment.driverId?._id?.toString() || null,
      routeId: assignment.routeId._id.toString(),
      locationSource,
    });
  }

  return buses;
}

async function getActiveMapStudents(routeId = null) {
  const query = {
    paymentVerified: true,
    status: 'active',
  };

  if (routeId) {
    query.defaultRouteId = routeId;
  }

  const students = await Student.find(query).select(
    'name code rollNo defaultRouteId lastLocation lastLocationUpdatedAt schedule pickupStop stop paymentVerified status'
  );

  return students
    .filter(isStudentActiveForToday)
    .map((student) => {
      const coords = resolveStudentCoordinates(student);
      if (!coords) return null;

      return {
        id: student._id.toString(),
        name: student.name,
        code: student.code,
        rollNo: student.rollNo,
        routeId: student.defaultRouteId?.toString() || null,
        lat: coords.lat,
        lng: coords.lng,
        locationSource: coords.source,
        lastLocationUpdatedAt: student.lastLocationUpdatedAt || null,
      };
    })
    .filter(Boolean);
}

async function isDriverOnActiveShift(driverId) {
  const activeDriverIds = await getDriversOnActiveShift();
  return activeDriverIds.includes(String(driverId));
}

module.exports = {
  getTodayBounds,
  isStudentActiveForToday,
  resolveStopCoordinates,
  resolveStudentCoordinates,
  getDriversOnActiveShift,
  getActiveMapBuses,
  getActiveMapStudents,
  isDriverOnActiveShift,
};
