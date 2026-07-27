import { useEffect, useMemo, useState } from 'react';
import { Search, Filter, Download, CheckCircle, XCircle, Eye, FileText } from 'lucide-react';
import { feePaymentApi } from '../services/api';
import { socketService } from '../services/socket';

export function FeeManagement() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payments, setPayments] = useState([]);
  const [savingId, setSavingId] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const load = async () => {
    try {
      setError('');
      setLoading(true);
      const data = await feePaymentApi.list();
      setPayments(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || 'Failed to load fee payments');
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
    // Listen for new fee payments from mobile app
    socketService.on('payment:submitted', (data) => {
      console.log('Payment submitted received:', data);
      // Reload the payments list to show the new payment
      load();
    });

    // Listen for fee updates
    socketService.on('fee:updated', (data) => {
      console.log('Fee payment update received:', data);
      setPayments((prev) => {
        const exists = prev.find((p) => p._id === data._id);
        if (exists) {
          return prev.map((p) => (p._id === data._id ? { ...p, ...data } : p));
        }
        return [data, ...prev];
      });
    });

    // Listen for dashboard updates related to fees
    socketService.onDashboardUpdate((data) => {
      if (data.type === 'fee') {
        load();
      }
    });

    return () => {
      socketService.off('payment:submitted');
      socketService.off('fee:updated');
      socketService.off('dashboard:update');
    };
  }, []);

  const filtered = useMemo(() => {
    if (!search) return payments;
    const q = search.toLowerCase();
    return payments.filter((p) => {
      return (
        p.studentId?.name?.toLowerCase().includes(q) ||
        p.studentId?.code?.toLowerCase().includes(q) ||
        p.feePlanId?.name?.toLowerCase().includes(q) ||
        String(p.amountPaid || '').toLowerCase().includes(q) ||
        p.status?.toLowerCase().includes(q)
      );
    });
  }, [payments, search]);

  const verifiedCount = payments.filter((p) => p.status === 'verified').length;
  const pendingCount = payments.filter((p) => p.status === 'pending').length;
  const rejectedCount = payments.filter((p) => p.status === 'rejected').length;
  const totalAmount = payments
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + (Number(p.amountPaid) || Number(p.amount) || 0), 0);

  const updatePaymentStatus = async (payment, status) => {
    const id = payment?._id || payment?.id;
    if (!id) return;

    if (status === 'rejected') {
      const ok = window.confirm('Reject this payment?');
      if (!ok) return;
    }
    if (status === 'verified') {
      const ok = window.confirm('Approve/verify this payment?');
      if (!ok) return;
    }

    try {
      setSavingId(id);
      await feePaymentApi.update(id, { status });
      await load();
    } catch (e) {
      setError(e?.message || 'Failed to update payment');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Fee Management</h1>
          <p className="text-slate-600 mt-1">Manage student fee payments and verifications</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
          <Download className="w-5 h-5 text-slate-600" />
          Export Report
        </button>
      </div>

      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
          onClick={() => setSelectedReceipt(null)}
        >
          <div
            className="relative w-full max-w-4xl rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedReceipt(null)}
              className="absolute right-3 top-3 rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close receipt preview"
            >
              <XCircle className="h-6 w-6" />
            </button>
            <div className="max-h-[85vh] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
              <img
                src={`data:image/jpeg;base64,${selectedReceipt}`}
                alt="Student fee receipt"
                className="mx-auto max-h-[80vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard 
          label="Total Collected" 
          value={`PKR ${Number(totalAmount || 0).toLocaleString()}`}
          icon={<CheckCircle className="w-6 h-6 text-white" />}
          bgGradient="from-green-500 to-green-600"
        />
        <StatCard 
          label="Verified Payments" 
          value={verifiedCount}
          icon={<CheckCircle className="w-6 h-6 text-white" />}
          bgGradient="from-cyan-500 to-cyan-600"
        />
        <StatCard 
          label="Pending Approval" 
          value={pendingCount}
          icon={<FileText className="w-6 h-6 text-white" />}
          bgGradient="from-yellow-500 to-yellow-600"
        />
        <StatCard 
          label="Rejected" 
          value={rejectedCount}
          icon={<XCircle className="w-6 h-6 text-white" />}
          bgGradient="from-red-500 to-red-600"
        />
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name or ID..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors" disabled>
            <Filter className="w-5 h-5 text-slate-600" />
            Filter
          </button>
        </div>

        {loading ? (
          <p className="text-slate-600">Loading payments...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-slate-700">Payment</th>
                  <th className="text-left py-3 px-4 text-slate-700">Student</th>
                  <th className="text-left py-3 px-4 text-slate-700">Amount</th>
                  <th className="text-left py-3 px-4 text-slate-700">Plan</th>
                  <th className="text-left py-3 px-4 text-slate-700">Submitted</th>
                  <th className="text-left py-3 px-4 text-slate-700">Receipt</th>
                  <th className="text-left py-3 px-4 text-slate-700">Status</th>
                  <th className="text-left py-3 px-4 text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((payment) => (
                  <PaymentRow
                    key={payment._id || payment.id}
                    payment={payment}
                    saving={String(savingId) === String(payment._id || payment.id)}
                    onApprove={() => updatePaymentStatus(payment, 'verified')}
                    onReject={() => updatePaymentStatus(payment, 'rejected')}
                    onViewReceipt={() => setSelectedReceipt(payment.receiptImage)}
                  />
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-600">
                      No payments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, bgGradient }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-slate-600 text-sm">{label}</p>
          <h2 className="text-slate-900 mt-2">{value}</h2>
        </div>
        <div className={`w-12 h-12 bg-gradient-to-br ${bgGradient} rounded-lg flex items-center justify-center`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function PaymentRow({ payment, onApprove, onReject, onViewReceipt, saving }) {
  const getStatusStyles = (status) => {
    switch (status) {
      case 'verified':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return '';
    }
  };

  const getActions = (payment) => {
    if (payment.status === 'pending') {
      return (
        <div className="flex gap-2">
          <button
            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm disabled:opacity-50"
            onClick={onApprove}
            disabled={saving}
          >
            Approve
          </button>
          <button
            className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm disabled:opacity-50"
            onClick={onReject}
            disabled={saving}
          >
            Reject
          </button>
        </div>
      );
    }
    if (payment.status === 'verified') {
      return <CheckCircle className="w-5 h-5 text-green-600" />;
    }
    if (payment.status === 'rejected') {
      return (
        <button className="px-3 py-1 text-blue-600 hover:text-blue-700 text-sm" type="button" onClick={() => window.alert('Review flow not implemented yet')}
        >
          Review
        </button>
      );
    }
  };

  return (
    <tr className="border-b border-slate-100 hover:bg-slate-50">
      <td className="py-3 px-4 text-slate-900">{payment._id?.slice(-6) || payment.id}</td>
      <td className="py-3 px-4">
        <div>
          <p className="text-slate-900">{payment.studentId?.name || 'Unknown'}</p>
          <p className="text-slate-600 text-sm">{payment.studentId?.code || ''}</p>
        </div>
      </td>
      <td className="py-3 px-4 text-slate-900">{typeof payment.amountPaid === 'number' ? `PKR ${payment.amountPaid.toLocaleString()}` : (payment.amount ? `PKR ${Number(payment.amount).toLocaleString()}` : '-')}</td>
      <td className="py-3 px-4 text-slate-900">{payment.feePlanId?.name || '-'}</td>
      <td className="py-3 px-4 text-slate-900">{payment.submittedAt ? new Date(payment.submittedAt).toLocaleDateString() : '-'}</td>
      <td className="py-3 px-4">
        {payment.receiptImage ? (
          <div className="flex items-center space-x-2">
            <button
              type="button"
              className="w-16 h-16 bg-slate-100 rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center"
              onClick={onViewReceipt}
              aria-label="View receipt"
            >
              <Eye className="w-6 h-6 text-slate-600" />
            </button>
            <div className="flex-1 text-center">
              <p className="text-xs text-slate-600">Click to view</p>
            </div>
          </div>
        ) : (
          <span className="text-slate-500 text-sm">No receipt</span>
        )}
      </td>
      <td className="py-3 px-4">
        <span className={`px-3 py-1 rounded text-sm ${getStatusStyles(payment.status)}`}>
          {payment.status}
        </span>
      </td>
      <td className="py-3 px-4">
        {getActions(payment)}
      </td>
    </tr>
  );
}

export default FeeManagement;
