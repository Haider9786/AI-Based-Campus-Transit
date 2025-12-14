const API_BASE = 'http://localhost:5000';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('adminToken') || ''}`,
});

async function handle(res) {
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Request failed');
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

export { API_BASE };