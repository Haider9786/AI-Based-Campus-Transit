import { useState } from 'react';
import { Search, Plus, Filter, Download, Eye, Edit, Trash2, QrCode, CheckCircle, XCircle } from 'lucide-react';

const mockStudents = [
  {
    id: 'ST2847',
    name: 'Sarah Johnson',
    rollNo: 'CS2025001',
    department: 'Computer Science',
    phone: '+1 234-567-8901',
    email: 'sarah.j@university.edu',
    route: 'Route A',
    qrStatus: 'active',
    feeStatus: 'verified'
  },
  {
    id: 'ST2846',
    name: 'Michael Chen',
    rollNo: 'EE2025002',
    department: 'Electrical Engineering',
    phone: '+1 234-567-8902',
    email: 'michael.c@university.edu',
    route: 'Route B',
    qrStatus: 'active',
    feeStatus: 'pending'
  },
  {
    id: 'ST2845',
    name: 'Emma Davis',
    rollNo: 'ME2025003',
    department: 'Mechanical Engineering',
    phone: '+1 234-567-8903',
    email: 'emma.d@university.edu',
    route: 'Route C',
    qrStatus: 'expired',
    feeStatus: 'verified'
  },
  {
    id: 'ST2844',
    name: 'James Wilson',
    rollNo: 'CS2025004',
    department: 'Computer Science',
    phone: '+1 234-567-8904',
    email: 'james.w@university.edu',
    route: 'Route A',
    qrStatus: 'active',
    feeStatus: 'verified'
  },
  {
    id: 'ST2843',
    name: 'Olivia Martinez',
    rollNo: 'BIO2025005',
    department: 'Biology',
    phone: '+1 234-567-8905',
    email: 'olivia.m@university.edu',
    route: 'Route D',
    qrStatus: 'active',
    feeStatus: 'rejected'
  },
];

export default function StudentsManagement() {
  const [view, setView] = useState('list');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const handleViewDetails = (student) => {
    setSelectedStudent(student);
    setView('detail');
  };

  /* -------------------------
        ADD STUDENT VIEW
  --------------------------- */
  if (view === 'add') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-slate-900">Add New Student</h1>
            <p className="text-slate-600 mt-1">Fill in the student information below</p>
          </div>
          <button
            onClick={() => setView('list')}
            className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
          >
            Back to List
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <form className="space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input label="Full Name *" placeholder="Enter student name" />
              <Input label="Roll Number *" placeholder="Enter roll number" />

              <Select label="Department *" options={[
                "Computer Science", "Electrical Engineering", "Mechanical Engineering", "Biology", "Mathematics"
              ]} />

              <Input label="Phone Number *" placeholder="+1 234-567-8900" />
              <Input label="Email Address *" placeholder="student@university.edu" />

              <Select label="Assigned Route *" options={[
                "Route A - North Campus",
                "Route B - South Campus",
                "Route C - East Campus",
                "Route D - West Campus"
              ]} />
            </div>

            <div>
              <label className="block text-sm text-slate-700 mb-2">Upload Fee Receipt</label>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-cyan-500 cursor-pointer">
                <UploadIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-slate-600 text-sm">Click to upload or drag and drop</p>
                <p className="text-slate-500 text-xs mt-1">PDF, JPG or PNG (max 5MB)</p>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-4">
              <button
                className="px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700"
              >
                Add Student & Generate QR Code
              </button>
              <button
                onClick={() => setView('list')}
                className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>

          </form>
        </div>
      </div>
    );
  }

  /* -------------------------
       STUDENT DETAILS VIEW
  --------------------------- */
  if (view === 'detail' && selectedStudent) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-slate-900">Student Details</h1>
            <p className="text-slate-600 mt-1">Complete information for {selectedStudent.name}</p>
          </div>
          <button
            onClick={() => setView('list')}
            className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
          >
            Back to List
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Profile */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
            <div className="w-32 h-32 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full mx-auto flex items-center justify-center text-white text-4xl mb-4">
              {selectedStudent.name.charAt(0)}
            </div>
            <h2 className="text-slate-900">{selectedStudent.name}</h2>
            <p className="text-slate-600 mt-1">{selectedStudent.rollNo}</p>

            <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
              <StatusDot label="QR Status" value={selectedStudent.qrStatus} />
              <StatusDot label="Fee" value={selectedStudent.feeStatus} />
            </div>
          </div>

          {/* Other info */}
          <div className="lg:col-span-2 space-y-6">

            <Card title="Personal Information">
              <GridInfo label="Department" value={selectedStudent.department} />
              <GridInfo label="Phone" value={selectedStudent.phone} />
              <GridInfo label="Email" value={selectedStudent.email} />
              <GridInfo label="Assigned Route" value={selectedStudent.route} />
            </Card>

            <Card title="QR Code">
              <div className="flex gap-6 items-center">
                <div className="w-40 h-40 bg-slate-100 rounded-lg flex items-center justify-center">
                  <QrCode className="w-32 h-32 text-slate-400" />
                </div>
                <button className="px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700">
                  Download QR Code
                </button>
              </div>
            </Card>

            <Card title="Fee Payment History">
              <FeeItem semester="Fall 2025" date="Nov 1, 2025" />
              <FeeItem semester="Spring 2025" date="Mar 5, 2025" />
            </Card>

          </div>
        </div>
      </div>
    );
  }

  /* -------------------------
          LIST VIEW
  --------------------------- */
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Students Management</h1>
          <p className="text-slate-600 mt-1">Manage all registered students</p>
        </div>
        <button
          onClick={() => setView('add')}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700"
        >
          <Plus className="w-5 h-5" />
          Add New Student
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">

        {/* Search + actions */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, roll number, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          <ActionButton icon={<Filter className="w-5 h-5" />} label="Filter" />
          <ActionButton icon={<Download className="w-5 h-5" />} label="Export" />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <Th title="Student" />
                <Th title="Roll No" />
                <Th title="Department" />
                <Th title="Contact" />
                <Th title="Route" />
                <Th title="QR Status" />
                <Th title="Fee Status" />
                <Th title="Actions" />
              </tr>
            </thead>

            <tbody>
              {mockStudents.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={s.name} />
                      <div>
                        <p className="text-slate-900">{s.name}</p>
                        <p className="text-slate-600 text-sm">{s.id}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4">{s.rollNo}</td>
                  <td className="py-3 px-4">{s.department}</td>

                  <td className="py-3 px-4">
                    <p className="text-slate-900 text-sm">{s.phone}</p>
                    <p className="text-slate-600 text-xs">{s.email}</p>
                  </td>

                  <td className="py-3 px-4">{s.route}</td>

                  <td className="py-3 px-4">
                    <Badge value={s.qrStatus} />
                  </td>

                  <td className="py-3 px-4">
                    <FeeBadge value={s.feeStatus} />
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <IconBtn icon={<Eye className="w-4 h-4 text-blue-600" />} onClick={() => handleViewDetails(s)} />
                      <IconBtn icon={<Edit className="w-4 h-4 text-green-600" />} />
                      <IconBtn icon={<Trash2 className="w-4 h-4 text-red-600" />} />
                    </div>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </div>
    </div>
  );
}

/* -----------------------------------
     SMALL REUSABLE HELPERS (JSX)
------------------------------------ */

function Input({ label, placeholder }) {
  return (
    <div>
      <label className="block text-sm text-slate-700 mb-2">{label}</label>
      <input
        type="text"
        placeholder={placeholder}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
      />
    </div>
  );
}

function Select({ label, options }) {
  return (
    <div>
      <label className="block text-sm text-slate-700 mb-2">{label}</label>
      <select className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500">
        <option>Select</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

function UploadIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
    </svg>
  );
}

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-slate-900 mb-4">{title}</h3>
      {children}
    </div>
  );
}

function FeeItem({ semester, date }) {
  return (
    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
      <div>
        <p className="text-slate-900 text-sm">Semester {semester}</p>
        <p className="text-slate-600 text-xs mt-1">Paid on {date}</p>
      </div>
      <span className="px-3 py-1 bg-green-200 text-green-900 rounded text-sm">Verified</span>
    </div>
  );
}

function Avatar({ name }) {
  return (
    <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 text-white rounded-full flex items-center justify-center">
      {name.charAt(0)}
    </div>
  );
}

function Th({ title }) {
  return (
    <th className="text-left py-3 px-4 text-slate-700">{title}</th>
  );
}

function ActionButton({ icon, label }) {
  return (
    <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">
      {icon}
      {label}
    </button>
  );
}

function Badge({ value }) {
  return (
    <span className={`px-2 py-1 rounded text-xs ${
      value === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
    }`}>
      {value}
    </span>
  );
}

function FeeBadge({ value }) {
  const styles = {
    verified: "bg-green-100 text-green-800",
    pending: "bg-yellow-100 text-yellow-800",
    rejected: "bg-red-100 text-red-800"
  };

  return (
    <span className={`px-2 py-1 rounded text-xs ${styles[value]}`}>
      {value}
    </span>
  );
}

function IconBtn({ icon, onClick }) {
  return (
    <button onClick={onClick} className="p-2 hover:bg-slate-100 rounded-lg">
      {icon}
    </button>
  );
}

function GridInfo({ label, value }) {
  return (
    <div>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="text-slate-900 mt-1">{value}</p>
    </div>
  );
}

function StatusDot({ label, value }) {
  const color = value === 'active' || value === 'verified' ? 'bg-green-500' : 'bg-red-500';
  return (
    <div className="flex items-center justify-center gap-2 text-sm">
      <span className={`w-2 h-2 rounded-full ${color}`}></span>
      <span className="text-slate-600">{label}: {value}</span>
    </div>
  );
}
