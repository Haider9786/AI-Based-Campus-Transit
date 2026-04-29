import { useEffect, useState } from "react";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import { studentApi } from "../services/api";
import { socketService } from "../services/socket";
import Modal, { FormField } from "../components/Modal";

const emptyForm = {
  code: "",
  rollNo: "",
  name: "",
  department: "",
  phone: "",
  email: "",
  status: "active",
};

export default function StudentsManagement() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    try {
      setError("");
      const data = await studentApi.list();
      setStudents(data);
    } catch (err) {
      setError(err.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Real-time: refresh when students activate their accounts
  useEffect(() => {
    socketService.onStudentActivated((data) => {
      console.log('Student activated:', data);
      load(); // Refresh the list to show updated status
    });

    return () => {
      socketService.off('student:activated');
    };
  }, []);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await studentApi.create(form);
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (student) => {
    setEditingId(student._id);
    setForm({
      code: student.code,
      rollNo: student.rollNo,
      name: student.name,
      department: student.department || "",
      phone: student.phone || "",
      email: student.email || "",
      status: student.status || "active",
    });
    setShowForm(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    try {
      await studentApi.update(editingId, form);
      setEditingId(null);
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      await studentApi.remove(id);
      await load();
    } catch (err) {
      setError(err.message || "Delete failed");
    }
  };

  const filtered = students.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.rollNo?.toLowerCase().includes(q) ||
      s.code?.toLowerCase().includes(q) ||
      s.department?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-slate-900">Students Management</h1>
          <p className="text-slate-600 mt-1">Manage all registered students</p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setForm(emptyForm);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700"
        >
          <Plus className="w-5 h-5" /> New Student
        </button>
      </div>

      {error && <div className="p-3 rounded border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, roll no, code, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-slate-600">Loading students...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <Th title="Code" />
                  <Th title="Roll No" />
                  <Th title="Name" />
                  <Th title="Department" />
                  <Th title="Contact" />
                  <Th title="Status" />
                  <Th title="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4 text-sm text-slate-900">{s.code}</td>
                    <td className="py-3 px-4 text-sm text-slate-900">{s.rollNo}</td>
                    <td className="py-3 px-4 text-sm text-slate-900">{s.name}</td>
                    <td className="py-3 px-4 text-sm text-slate-700">{s.department || "-"}</td>
                    <td className="py-3 px-4 text-sm text-slate-700">
                      <div>{s.phone || "-"}</div>
                      <div className="text-xs text-slate-500">{s.email || ""}</div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <StatusBadge value={s.status} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <IconBtn icon={<Edit className="w-4 h-4 text-green-600" />} onClick={() => startEdit(s)} />
                        <IconBtn icon={<Trash2 className="w-4 h-4 text-red-600" />} onClick={() => handleDelete(s._id)} />
                      </div>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan={7} className="py-4 text-center text-slate-600">
                      No students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={showForm}
        title="Student"
        onClose={() => {
          setEditingId(null);
          setForm(emptyForm);
          setShowForm(false);
        }}
        width="max-w-3xl"
        editingId={editingId}
        saving={saving}
      >
        <form id="modal-form" onSubmit={editingId ? handleUpdate : handleCreate} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              label="Student Code"
              name="code"
              value={form.code}
              onChange={onChange}
              required
              placeholder="Enter student code"
            />
            <FormField
              label="Roll Number"
              name="rollNo"
              value={form.rollNo}
              onChange={onChange}
              required
              placeholder="Enter roll number"
            />
            <FormField
              label="Full Name"
              name="name"
              value={form.name}
              onChange={onChange}
              required
              placeholder="Enter full name"
            />
            <FormField
              label="Department"
              name="department"
              value={form.department}
              onChange={onChange}
              placeholder="Enter department"
            />
            <FormField
              label="Phone Number"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={onChange}
              placeholder="Enter phone number"
            />
            <FormField
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              placeholder="Enter email address"
            />
            <FormField
              label="Status"
              name="status"
              type="select"
              value={form.status}
              onChange={onChange}
              options={[
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
                { value: "suspended", label: "Suspended" }
              ]}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Th({ title }) {
  return <th className="text-left text-xs font-semibold text-slate-500 py-2 px-4 uppercase">{title}</th>;
}

function IconBtn({ icon, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50"
    >
      {icon}
    </button>
  );
}

function StatusBadge({ value }) {
  const map = {
    active: "bg-green-100 text-green-700",
    inactive: "bg-slate-100 text-slate-700",
    suspended: "bg-red-100 text-red-700",
  };
  return <span className={`px-3 py-1 rounded text-xs ${map[value] || "bg-slate-100 text-slate-700"}`}>{value}</span>;
}
