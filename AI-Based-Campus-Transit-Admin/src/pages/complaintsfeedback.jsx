import { useEffect, useMemo, useState } from 'react';
import { Search, Filter, MessageSquare, AlertCircle, CheckCircle2, X } from 'lucide-react';
import Modal from '../components/Modal';
import { complaintApi } from '../services/api';
import { socketService } from '../services/socket';

export function ComplaintsFeedback() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const data = await complaintApi.list();
      setComplaints(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  // Initial data load
  useEffect(() => {
    load();
  }, []);

  // Real-time socket subscriptions
  useEffect(() => {
    // Listen for new complaints from mobile app
    socketService.onComplaintNew((data) => {
      console.log('New complaint received:', data);
      const newComplaint = data.complaint || data;
      setComplaints((prev) => {
        const exists = prev.find((c) => c._id === newComplaint._id);
        if (exists) return prev;
        return [newComplaint, ...prev];
      });
    });

    // Listen for complaint status updates
    socketService.onComplaintUpdated((data) => {
      console.log('Complaint updated:', data);
      setComplaints((prev) =>
        prev.map((c) => (c._id === data._id ? { ...c, ...data } : c))
      );
    });

    return () => {
      socketService.off('complaint:new');
      socketService.off('complaint:updated');
    };
  }, []);

  const filtered = useMemo(() => {
    if (!search) return complaints;
    const q = search.toLowerCase();
    return complaints.filter((c) => {
      return (
        c.code?.toLowerCase().includes(q) ||
        c.studentId?.name?.toLowerCase().includes(q) ||
        c.studentId?.code?.toLowerCase().includes(q) ||
        c.busNumber?.toLowerCase().includes(q) ||
        c.busId?.code?.toLowerCase().includes(q) ||
        c.route?.toLowerCase().includes(q) ||
        c.routeId?.name?.toLowerCase().includes(q) ||
        c.driverName?.toLowerCase().includes(q) ||
        c.category?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
      );
    });
  }, [complaints, search]);

  const pendingCount = complaints.filter((c) => c.status === 'pending').length;
  const inProgressCount = complaints.filter((c) => c.status === 'in-progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;

  const handleViewDetails = (complaint) => {
    setSelected(complaint);
    setShowDetail(true);
  };

  const handleMarkResolved = async (complaint) => {
    const id = complaint?._id || complaint?.id;
    if (!id) return;
    if (!window.confirm('Mark this complaint as resolved?')) return;

    try {
      setSaving(true);
      await complaintApi.update(id, { status: 'resolved' });
      await load();
      setShowDetail(false);
      setSelected(null);
    } catch (e) {
      setError(e?.message || 'Failed to update complaint');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Complaints & Feedback</h1>
          <p className="text-slate-600 mt-1">Manage student complaints and feedback</p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Complaints</p>
              <h2 className="text-slate-900 mt-2">{complaints.length}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-slate-500 to-slate-600 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Pending</p>
              <h2 className="text-slate-900 mt-2">{pendingCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">In Progress</p>
              <h2 className="text-slate-900 mt-2">{inProgressCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Resolved</p>
              <h2 className="text-slate-900 mt-2">{resolvedCount}</h2>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search complaints..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            disabled
          >
            <Filter className="w-5 h-5 text-slate-600" />
            Filter
          </button>
        </div>

        {loading ? (
          <p className="text-slate-600">Loading complaints...</p>
        ) : (
          <div className="space-y-4">
            {filtered.map((complaint) => (
              <div
                key={complaint._id || complaint.id || complaint.code}
                className={`p-4 rounded-lg border-2 ${
                  complaint.priority === 'high'
                    ? 'border-red-200 bg-red-50'
                    : complaint.priority === 'medium'
                      ? 'border-yellow-200 bg-yellow-50'
                      : 'border-blue-200 bg-blue-50'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-3 py-1 bg-slate-200 text-slate-800 rounded text-sm">{complaint.code}</span>
                      <span
                        className={`px-3 py-1 rounded text-sm ${
                          complaint.priority === 'high'
                            ? 'bg-red-200 text-red-900'
                            : complaint.priority === 'medium'
                              ? 'bg-yellow-200 text-yellow-900'
                              : 'bg-blue-200 text-blue-900'
                        }`}
                      >
                        {complaint.priority}
                      </span>
                      <span
                        className={`px-3 py-1 rounded text-sm ${
                          complaint.status === 'pending'
                            ? 'bg-red-100 text-red-800'
                            : complaint.status === 'in-progress'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {complaint.status}
                      </span>
                    </div>
                    <h4 className="text-slate-900 mb-2">{complaint.category || 'Complaint'}</h4>
                    <p className="text-slate-700 text-sm mb-3">{complaint.description || '-'}</p>
                    <div className="flex items-center gap-4 text-sm text-slate-600">
                      <span>By: {complaint.studentId?.name || 'Unknown'}</span>
                      <span>•</span>
                      <span>{complaint.busNumber || complaint.busId?.code || '-'}</span>
                      <span>•</span>
                      <span>{complaint.submittedAt ? new Date(complaint.submittedAt).toLocaleDateString() : '-'}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      className="px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm whitespace-nowrap"
                      onClick={() => handleViewDetails(complaint)}
                    >
                      View Details
                    </button>
                    {complaint.status !== 'resolved' && (
                      <button
                        className="px-4 py-2 border border-green-600 text-green-700 rounded-lg hover:bg-green-50 transition-colors text-sm whitespace-nowrap disabled:opacity-50"
                        onClick={() => handleMarkResolved(complaint)}
                        disabled={saving}
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {!filtered.length && <p className="text-slate-600">No complaints found.</p>}
          </div>
        )}
      </div>

      <Modal
        open={showDetail}
        title="Complaint"
        onClose={() => {
          setShowDetail(false);
          setSelected(null);
        }}
        width="max-w-3xl"
        editingId={selected?._id || null}
        saving={saving}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-slate-900">{selected?.code || '-'}</div>
              <div className="text-slate-600 text-sm">{selected?.studentId?.name || 'Unknown Student'}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowDetail(false);
                setSelected(null);
              }}
              className="p-2 rounded hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded p-4">
              <div className="text-xs text-slate-500">Bus</div>
              <div className="text-slate-900 mt-1">{selected?.busNumber || selected?.busId?.code || '-'}</div>
            </div>
            <div className="bg-slate-50 rounded p-4">
              <div className="text-xs text-slate-500">Route</div>
              <div className="text-slate-900 mt-1">{selected?.route || selected?.routeId?.name || '-'}</div>
            </div>
            {selected?.driverName && (
              <div className="bg-slate-50 rounded p-4">
                <div className="text-xs text-slate-500">Driver</div>
                <div className="text-slate-900 mt-1">{selected.driverName}</div>
              </div>
            )}
          </div>

          <div className="bg-slate-50 rounded p-4">
            <div className="text-xs text-slate-500">Description</div>
            <div className="text-slate-900 mt-1">{selected?.description || '-'}</div>
          </div>

          <div className="flex gap-2">
            {selected?.status !== 'resolved' && (
              <button
                type="button"
                onClick={() => handleMarkResolved(selected)}
                disabled={saving}
                className="flex-1 px-4 py-3 bg-green-600 text-white rounded disabled:opacity-50"
              >
                Mark Resolved
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowDetail(false);
                setSelected(null);
              }}
              className="px-6 py-3 border rounded"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ComplaintsFeedback;
