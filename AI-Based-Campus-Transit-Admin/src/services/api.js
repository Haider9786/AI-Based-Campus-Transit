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
};

// Fee Payments
export const feePaymentApi = {
  list: () => fetch(`${API_BASE}/api/fee-payments`, { headers: authHeaders() }).then(handle),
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