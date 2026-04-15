const API_BASE = 'http://localhost:5000';

const authHeaders = () => {
  const token = localStorage.getItem('adminToken');
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token && token !== 'undefined' && token !== 'null') {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

async function handle(res) {
  if (res.status === 401) {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');

    if (typeof window !== 'undefined' && window.location?.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  if (!res.ok) {
    const msg = await res.text();
    console.error('API Error:', res.status, msg);
    throw new Error(msg || `Request failed with status ${res.status}`);
  }
  return res.json();
}

// Drivers
export const driverApi = {
  list: () => fetch(`${API_BASE}/api/drivers`, { headers: authHeaders() }).then(handle),
  create: (body) =>
    fetch(`${API_BASE}/api/drivers`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  update: (id, body) =>
    fetch(`${API_BASE}/api/drivers/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  remove: (id) =>
    fetch(`${API_BASE}/api/drivers/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handle),
  resetPassword: (id) =>
    fetch(`${API_BASE}/api/drivers/${id}/reset-password`, {
      method: 'POST',
      headers: authHeaders(),
    }).then(handle),
};

// Buses
export const busApi = {
  list: () => fetch(`${API_BASE}/api/buses`, { headers: authHeaders() }).then(handle),
  create: (body) =>
    fetch(`${API_BASE}/api/buses`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  update: (id, body) =>
    fetch(`${API_BASE}/api/buses/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  remove: (id) =>
    fetch(`${API_BASE}/api/buses/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handle),
};

// Routes
export const routeApi = {
  list: () => fetch(`${API_BASE}/api/routes`, { headers: authHeaders() }).then(handle),
  create: (body) =>
    fetch(`${API_BASE}/api/routes`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  getAssignments: (routeId) =>
    fetch(`${API_BASE}/api/routes/${routeId}/assignments`, { headers: authHeaders() }).then(handle),
  createAssignment: (routeId, body) =>
    fetch(`${API_BASE}/api/routes/${routeId}/assignments`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
};

// Students
export const studentApi = {
  list: () => fetch(`${API_BASE}/api/students`, { headers: authHeaders() }).then(handle),
  create: (body) =>
    fetch(`${API_BASE}/api/students`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  update: (id, body) =>
    fetch(`${API_BASE}/api/students/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  remove: (id) =>
    fetch(`${API_BASE}/api/students/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handle),
};

// SOS Alerts
export const sosApi = {
  list: () => fetch(`${API_BASE}/api/sos`, { headers: authHeaders() }).then(handle),
  update: (id, body) =>
    fetch(`${API_BASE}/api/sos/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
};

// Complaints
export const complaintApi = {
  list: () => fetch(`${API_BASE}/api/complaints`, { headers: authHeaders() }).then(handle),
  update: (id, body) =>
    fetch(`${API_BASE}/api/complaints/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
};

// Fee Payments
export const feePaymentApi = {
  list: () => fetch(`${API_BASE}/api/fee-payments`, { headers: authHeaders() }).then(handle),
  update: (id, body) =>
    fetch(`${API_BASE}/api/fee-payments/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
};

// Telemetry / Tracking
export const telemetryApi = {
  latest: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/telemetry/latest?${qs}` : `${API_BASE}/api/telemetry/latest`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
};

// Boarding / QR Verification Logs
export const boardingApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/boarding?${qs}` : `${API_BASE}/api/boarding`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
};

// Maintenance
export const maintenanceApi = {
  listRequests: () => fetch(`${API_BASE}/api/maintenance/requests`, { headers: authHeaders() }).then(handle),
  updateRequest: (id, body) =>
    fetch(`${API_BASE}/api/maintenance/requests/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  listActions: (requestId) =>
    fetch(`${API_BASE}/api/maintenance/requests/${requestId}/actions`, { headers: authHeaders() }).then(handle),
  createAction: (requestId, body) =>
    fetch(`${API_BASE}/api/maintenance/requests/${requestId}/actions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
};

// Attendance / Payroll
export const payrollApi = {
  weeklyAttendance: () => fetch(`${API_BASE}/api/payroll/attendance/weekly`, { headers: authHeaders() }).then(handle),
  summary: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/payroll/summary?${qs}` : `${API_BASE}/api/payroll/summary`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
  process: (body) =>
    fetch(`${API_BASE}/api/payroll/process`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body || {}),
    }).then(handle),
};

// Dashboard Statistics
export const dashboardApi = {
  stats: () => fetch(`${API_BASE}/api/dashboard/stats`, { headers: authHeaders() }).then(handle),
};

// Admin / Settings
export const adminApi = {
  me: () => fetch(`${API_BASE}/api/admin/me`, { headers: authHeaders() }).then(handle),
  updateMe: (body) =>
    fetch(`${API_BASE}/api/admin/me`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  changePassword: (body) =>
    fetch(`${API_BASE}/api/admin/change-password`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  createBackup: () =>
    fetch(`${API_BASE}/api/admin/backup`, {
      method: 'POST',
      headers: authHeaders(),
    }).then(handle),
  listUsers: () => fetch(`${API_BASE}/api/admin/users`, { headers: authHeaders() }).then(handle),
  createUser: (body) =>
    fetch(`${API_BASE}/api/admin/users`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  removeUser: (id) =>
    fetch(`${API_BASE}/api/admin/users/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handle),
};

export { API_BASE };