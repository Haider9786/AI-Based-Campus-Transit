import { Search, Filter, MessageSquare, AlertCircle, CheckCircle2 } from 'lucide-react';

const mockComplaints = [
{ id: 'COMP-001', student: 'Sarah Johnson', category: 'Late Arrival', priority: 'high', description: 'Bus arrived 20 minutes late at North Plaza', status: 'pending', date: '2025-11-24', bus: 'Bus #12' },
{ id: 'COMP-002', student: 'Michael Chen', category: 'Driver Behavior', priority: 'medium', description: 'Driver was not following the proper route', status: 'in-progress', date: '2025-11-24', bus: 'Bus #5' },
{ id: 'COMP-003', student: 'Emma Davis', category: 'Bus Condition', priority: 'high', description: 'AC not working properly, very uncomfortable', status: 'pending', date: '2025-11-23', bus: 'Bus #18' },
{ id: 'COMP-004', student: 'James Wilson', category: 'Late Arrival', priority: 'low', description: 'Bus was 5 minutes late', status: 'resolved', date: '2025-11-23', bus: 'Bus #12' },
{ id: 'COMP-005', student: 'Olivia Martinez', category: 'Route Issue', priority: 'medium', description: 'Bus skipped my stop without notice', status: 'in-progress', date: '2025-11-22', bus: 'Bus #23' },
];

export function ComplaintsFeedback() {
const pendingCount = mockComplaints.filter(c => c.status === 'pending').length;
const inProgressCount = mockComplaints.filter(c => c.status === 'in-progress').length;
const resolvedCount = mockComplaints.filter(c => c.status === 'resolved').length;

return ( <div className="space-y-6"> <div className="flex items-center justify-between"> <div> <h1 className="text-slate-900">Complaints & Feedback</h1> <p className="text-slate-600 mt-1">Manage student complaints and feedback</p> </div> </div>

```
  {/* Stats */}  
  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">  
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">  
      <div className="flex items-center justify-between">  
        <div>  
          <p className="text-slate-600 text-sm">Total Complaints</p>  
          <h2 className="text-slate-900 mt-2">{mockComplaints.length}</h2>  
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

  {/* Complaints List */}  
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">  
    <div className="flex items-center gap-4 mb-6">  
      <div className="flex-1 relative">  
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />  
        <input  
          type="text"  
          placeholder="Search complaints..."  
          className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"  
        />  
      </div>  
      <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">  
        <Filter className="w-5 h-5 text-slate-600" />  
        Filter  
      </button>  
    </div>  

    <div className="space-y-4">  
      {mockComplaints.map((complaint) => (  
        <div  
          key={complaint.id}  
          className={`p-4 rounded-lg border-2 ${  
            complaint.priority === 'high' ? 'border-red-200 bg-red-50' :  
            complaint.priority === 'medium' ? 'border-yellow-200 bg-yellow-50' :  
            'border-blue-200 bg-blue-50'  
          }`}  
        >  
          <div className="flex items-start justify-between mb-3">  
            <div className="flex-1">  
              <div className="flex items-center gap-3 mb-2">  
                <span className="px-3 py-1 bg-slate-200 text-slate-800 rounded text-sm">{complaint.id}</span>  
                <span className={`px-3 py-1 rounded text-sm ${  
                  complaint.priority === 'high' ? 'bg-red-200 text-red-900' :  
                  complaint.priority === 'medium' ? 'bg-yellow-200 text-yellow-900' :  
                  'bg-blue-200 text-blue-900'  
                }`}>  
                  {complaint.priority}  
                </span>  
                <span className={`px-3 py-1 rounded text-sm ${  
                  complaint.status === 'pending' ? 'bg-red-100 text-red-800' :  
                  complaint.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :  
                  'bg-green-100 text-green-800'  
                }`}>  
                  {complaint.status}  
                </span>  
              </div>  
              <h4 className="text-slate-900 mb-2">{complaint.category}</h4>  
              <p className="text-slate-700 text-sm mb-3">{complaint.description}</p>  
              <div className="flex items-center gap-4 text-sm text-slate-600">  
                <span>By: {complaint.student}</span>  
                <span>•</span>  
                <span>{complaint.bus}</span>  
                <span>•</span>  
                <span>{complaint.date}</span>  
              </div>  
            </div>  
            <div className="flex flex-col gap-2">  
              <button className="px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm whitespace-nowrap">  
                View Details  
              </button>  
              {complaint.status !== 'resolved' && (  
                <button className="px-4 py-2 border border-green-600 text-green-700 rounded-lg hover:bg-green-50 transition-colors text-sm whitespace-nowrap">  
                  Mark Resolved  
                </button>  
              )}  
            </div>  
          </div>  
        </div>  
      ))}  
    </div>  
  </div>  
</div>  
);
}

export default ComplaintsFeedback;
