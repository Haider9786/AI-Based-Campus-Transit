import { User, Bell, Shield, Database, Users, Mail } from 'lucide-react';

export function Settings() {
  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-slate-900">Settings</h1>
        <p className="text-slate-600 mt-1">Manage system configuration and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT MAIN PANELS */}
        <div className="lg:col-span-2 space-y-6">

          {/* Admin Profile */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">Admin Profile</h3>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input label="Full Name" defaultValue="System Administrator" />
                <Input label="Email Address" defaultValue="admin@campustransit.edu" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input label="Phone Number" defaultValue="+1 234-567-8000" />
                <Input label="Department" defaultValue="Transportation Management" />
              </div>

              <button className="px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all">
                Update Profile
              </button>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">Notification Preferences</h3>
            </div>

            <div className="space-y-4">
              <ToggleSwitch
                label="SOS Emergency Alerts"
                description="Receive immediate notifications for emergency alerts"
                defaultChecked
              />
              <ToggleSwitch
                label="Maintenance Alerts"
                description="Get notified about vehicle maintenance needs"
                defaultChecked
              />
              <ToggleSwitch
                label="Complaint Notifications"
                description="Receive alerts for new student complaints"
                defaultChecked
              />
              <ToggleSwitch
                label="Fee Payment Updates"
                description="Get notified about pending fee approvals"
              />
              <ToggleSwitch
                label="Email Notifications"
                description="Receive email summaries of daily activities"
                defaultChecked
              />
            </div>
          </div>

          {/* Security Settings */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">Security Settings</h3>
            </div>

            <div className="space-y-4">
              <Input type="password" label="Current Password" placeholder="Enter current password" />
              <Input type="password" label="New Password" placeholder="Enter new password" />
              <Input type="password" label="Confirm New Password" placeholder="Confirm new password" />

              <button className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                Change Password
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT SIDE PANELS */}
        <div className="space-y-6">

          {/* User Management */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">User Management</h3>
            </div>

            <p className="text-slate-600 text-sm mb-4">Manage sub-administrators and staff access</p>

            <RoleItem role="Super Admin" access="Full Access" />
            <RoleItem role="Transport Manager" access="Limited Access" />
            <RoleItem role="Support Staff" access="View Only" />

            <button className="w-full px-4 py-2 border border-green-600 text-green-700 rounded-lg hover:bg-green-50 text-sm">
              Add New User
            </button>
          </div>

          {/* System Info */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                <Database className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-slate-900">System Info</h3>
            </div>

            <div className="space-y-3">
              <InfoRow label="Version" value="v2.5.1" />
              <InfoRow label="Database" value="MySQL 8.0" />
              <InfoRow label="Last Backup" value="2 hours ago" />
              <InfoRow label="Storage Used" value="24.5 GB" />
            </div>

            <button className="w-full mt-4 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm">
              Create Backup
            </button>
          </div>

          {/* Support */}
          <div className="bg-gradient-to-br from-cyan-50 to-blue-50 border border-cyan-200 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-cyan-900">Need Help?</h3>
            </div>

            <p className="text-cyan-800 text-sm mb-4">Contact our support team for assistance</p>

            <button className="w-full px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 text-sm">
              Contact Support
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Settings;

function Input({ label, placeholder, defaultValue, type = "text" }) {
  return (
    <div>
      <label className="block text-sm text-slate-700 mb-2">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-cyan-500"
      />
    </div>
  );
}

function ToggleSwitch({ label, description, defaultChecked }) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
      <div>
        <p className="text-slate-900">{label}</p>
        <p className="text-slate-600 text-sm mt-1">{description}</p>
      </div>

      <label className="relative inline-flex items-center cursor-pointer">
        <input type="checkbox" className="sr-only peer" defaultChecked={defaultChecked} />
        <div className="w-11 h-6 bg-slate-300 rounded-full peer peer-checked:bg-cyan-600 peer-checked:after:translate-x-full after:absolute after:content-[''] after:w-5 after:h-5 after:bg-white after:rounded-full after:top-[2px] after:left-[2px] after:transition-all"></div>
      </label>
    </div>
  );
}

function RoleItem({ role, access }) {
  return (
    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg mb-3">
      <div>
        <p className="text-slate-900 text-sm">{role}</p>
        <p className="text-slate-600 text-xs">{access}</p>
      </div>
      <span className="text-green-600 text-sm">Active</span>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-600 text-sm">{label}</span>
      <span className="text-slate-900 text-sm">{value}</span>
    </div>
  );
}
