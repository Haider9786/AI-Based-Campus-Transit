import { Search, Filter, Download, CheckCircle, XCircle, Eye, FileText } from 'lucide-react';

const mockPayments = [
  { id: 'PAY-001', student: 'Sarah Johnson', studentId: 'ST2847', amount: '$450', semester: 'Fall 2025', status: 'verified', receiptUploaded: true, submittedDate: '2025-11-01' },
  { id: 'PAY-002', student: 'Michael Chen', studentId: 'ST2846', amount: '$450', semester: 'Fall 2025', status: 'pending', receiptUploaded: true, submittedDate: '2025-11-20' },
  { id: 'PAY-003', student: 'Emma Davis', studentId: 'ST2845', amount: '$450', semester: 'Fall 2025', status: 'verified', receiptUploaded: true, submittedDate: '2025-11-05' },
  { id: 'PAY-004', student: 'James Wilson', studentId: 'ST2844', amount: '$450', semester: 'Fall 2025', status: 'pending', receiptUploaded: true, submittedDate: '2025-11-22' },
  { id: 'PAY-005', student: 'Olivia Martinez', studentId: 'ST2843', amount: '$450', semester: 'Fall 2025', status: 'rejected', receiptUploaded: true, submittedDate: '2025-11-18' },
  { id: 'PAY-006', student: 'Liam Anderson', studentId: 'ST2842', amount: '$450', semester: 'Fall 2025', status: 'verified', receiptUploaded: true, submittedDate: '2025-11-03' },
];

export function FeeManagement() {
  const verifiedCount = mockPayments.filter(p => p.status === 'verified').length;
  const pendingCount = mockPayments.filter(p => p.status === 'pending').length;
  const rejectedCount = mockPayments.filter(p => p.status === 'rejected').length;
  const totalAmount = mockPayments.filter(p => p.status === 'verified').length * 450;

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

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard 
          label="Total Collected" 
          value={`$${totalAmount.toLocaleString()}`}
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
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
            <Filter className="w-5 h-5 text-slate-600" />
            Filter
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-slate-700">Payment ID</th>
                <th className="text-left py-3 px-4 text-slate-700">Student</th>
                <th className="text-left py-3 px-4 text-slate-700">Amount</th>
                <th className="text-left py-3 px-4 text-slate-700">Semester</th>
                <th className="text-left py-3 px-4 text-slate-700">Submitted Date</th>
                <th className="text-left py-3 px-4 text-slate-700">Receipt</th>
                <th className="text-left py-3 px-4 text-slate-700">Status</th>
                <th className="text-left py-3 px-4 text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {mockPayments.map((payment) => (
                <PaymentRow key={payment.id} payment={payment} />
              ))}
            </tbody>
          </table>
        </div>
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

function PaymentRow({ payment }) {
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
          <button className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm">
            Approve
          </button>
          <button className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-sm">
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
        <button className="px-3 py-1 text-blue-600 hover:text-blue-700 text-sm">
          Review
        </button>
      );
    }
  };

  return (
    <tr className="border-b border-slate-100 hover:bg-slate-50">
      <td className="py-3 px-4 text-slate-900">{payment.id}</td>
      <td className="py-3 px-4">
        <div>
          <p className="text-slate-900">{payment.student}</p>
          <p className="text-slate-600 text-sm">{payment.studentId}</p>
        </div>
      </td>
      <td className="py-3 px-4 text-slate-900">{payment.amount}</td>
      <td className="py-3 px-4 text-slate-900">{payment.semester}</td>
      <td className="py-3 px-4 text-slate-900">{payment.submittedDate}</td>
      <td className="py-3 px-4">
        {payment.receiptUploaded ? (
          <button className="flex items-center gap-2 text-blue-600 hover:text-blue-700">
            <Eye className="w-4 h-4" />
            <span className="text-sm">View</span>
          </button>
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
