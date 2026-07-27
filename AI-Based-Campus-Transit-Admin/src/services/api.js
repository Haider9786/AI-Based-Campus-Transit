const API_BASE = 'http://127.0.0.1:5000';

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
  attendanceStats: {
    monthly: () => fetch(`${API_BASE}/api/driver-attendance/stats/monthly`, { headers: authHeaders() }).then(handle),
    levels: () => fetch(`${API_BASE}/api/driver-attendance/stats/levels`, { headers: authHeaders() }).then(handle),
  },
};

// Driver Attendance
export const driverAttendanceApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/driver-attendance/all?${qs}` : `${API_BASE}/api/driver-attendance/all`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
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
  deleteAssignment: (routeId, assignmentId) =>
    fetch(`${API_BASE}/api/routes/${routeId}/assignments/${assignmentId}`, {
      method: 'DELETE',
      headers: authHeaders(),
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

// QR Logs
export const qrLogApi = {
  list: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return fetch(`${API_BASE}/api/qr-logs?${queryString}`, { headers: authHeaders() }).then(handle);
  },
  get: (id) => fetch(`${API_BASE}/api/qr-logs/${id}`, { headers: authHeaders() }).then(handle),
  delete: (id) =>
    fetch(`${API_BASE}/api/qr-logs/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handle),
};

// Analytics
export const analyticsApi = {
  overview: () => fetch(`${API_BASE}/api/analytics/overview`, { headers: authHeaders() }).then(handle),
  ridershipTrends: () => fetch(`${API_BASE}/api/analytics/ridership-trends`, { headers: authHeaders() }).then(handle),
  busEfficiency: () => fetch(`${API_BASE}/api/analytics/bus-efficiency`, { headers: authHeaders() }).then(handle),
  complaintCategories: () => fetch(`${API_BASE}/api/analytics/complaint-categories`, { headers: authHeaders() }).then(handle),
  revenueSummary: () => fetch(`${API_BASE}/api/analytics/revenue-summary`, { headers: authHeaders() }).then(handle),
  routeUsage: () => fetch(`${API_BASE}/api/analytics/route-usage`, { headers: authHeaders() }).then(handle),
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

// Student Tracking (for admin live map)
export const studentTrackingApi = {
  active: () => fetch(`${API_BASE}/api/mobile/active-students`, { headers: authHeaders() }).then(handle),
};

// Active buses on map (same source as mobile apps)
export const busesTrackingApi = {
  active: () => fetch(`${API_BASE}/api/mobile/active-buses`, { headers: authHeaders() }).then(handle),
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
  getStatistics: () => fetch(`${API_BASE}/api/maintenance/statistics`, { headers: authHeaders() }).then(handle),
};

// Attendance / Payroll
export const payrollApi = {
  weeklyAttendance: () => fetch(`${API_BASE}/api/payroll/attendance/weekly`, { headers: authHeaders() }).then(handle),
  summary: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/payroll/summary?${qs}` : `${API_BASE}/api/payroll/summary`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
  slip: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/payroll/slip?${qs}` : `${API_BASE}/api/payroll/slip`;
    return fetch(url, { headers: authHeaders() })
      .then(async (res) => {
        if (res.ok) return handle(res);
        if (res.status !== 404) return handle(res);

        const summary = await payrollApi.summary(params);
        const payouts = Array.isArray(summary?.payouts) ? summary.payouts : [];
        const payout = payouts.find((item) => String(item?.driverId?._id || item?.driverId) === String(params.driverId));

        if (!payout) {
          throw new Error('Payroll record not found for this driver');
        }

        const baseSalary = Number(payout.driverId?.baseSalary) || 40000;
        return {
          month: summary.month,
          year: summary.year,
          monthLabel: new Date(Date.UTC(Number(summary.year), Number(summary.month) - 1, 1)).toLocaleString('default', { month: 'long', year: 'numeric' }),
          run: summary.run || null,
          driver: {
            _id: payout.driverId?._id || params.driverId,
            code: payout.driverId?.code || '',
            name: payout.driverId?.name || 'Unknown',
            phone: payout.driverId?.phone || '',
            baseSalary,
          },
          payroll: {
            daysPresent: payout.daysPresent ?? 0,
            basicSalary: baseSalary,
            ta: payout.ta ?? 0,
            da: payout.da ?? 0,
            gross: payout.gross ?? 0,
            status: payout.status || 'pending',
            payslipUrl: payout.payslipUrl || '',
          },
        };
      });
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

// Absence Management
export const absenceApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/absences?${qs}` : `${API_BASE}/api/absences`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
  mark: (body) =>
    fetch(`${API_BASE}/api/absences`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  adminList: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/absences/admin?${qs}` : `${API_BASE}/api/absences/admin`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
};

// Advanced AI/ML Workflows
export const aiMlApi = {
  runMaintenanceAnalysis: (body = {}) =>
    fetch(`${API_BASE}/api/ai/ml/maintenance/analyze`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  suggestStops: (body = {}) =>
    fetch(`${API_BASE}/api/ai/ml/stops/suggest`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  optimizeRoute: (body) =>
    fetch(`${API_BASE}/api/ai/ml/routes/optimize`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handle),
  listRuns: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_BASE}/api/ai/ml/runs?${qs}` : `${API_BASE}/api/ai/ml/runs`;
    return fetch(url, { headers: authHeaders() }).then(handle);
  },
};

export { API_BASE };