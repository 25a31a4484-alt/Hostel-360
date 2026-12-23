import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Building2,
  CreditCard,
  Download,
  FileCode2,
  LayoutDashboard,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHostel } from '../../context/HostelContext';
import { DashboardLayout, NavItem } from './DashboardLayout';
import { exportToCsv, KpiCard, StatusText } from '../common/BrandPrimitives';
import { PhpExportPanel } from '../common/PhpExportPanel';
import { ComplaintCategory, Student } from '../../types/hostel';

interface Props {
  onOpenAssistant: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

const CHART_COLORS = ['#142B4A', '#14B8A6', '#284B7A', '#0D9488', '#D97706', '#64748B'];

export function UnionLeaderDashboard({ onOpenAssistant, onToast }: Props) {
  const {
    state,
    addHostel,
    deactivateHostel,
    addWarden,
    updateWarden,
    escalateComplaint,
    updateComplaint,
    createAnnouncement,
    updateSettings,
    resetDemoState,
  } = useHostel();

  const [tab, setTab] = useState('overview');
  const [studentQuery, setStudentQuery] = useState('');
  const [studentHostelFilter, setStudentHostelFilter] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [complaintHostelFilter, setComplaintHostelFilter] = useState('all');
  const [complaintCatFilter, setComplaintCatFilter] = useState('all');

  const [aiInsights, setAiInsights] = useState('');
  const [aiInsightsError, setAiInsightsError] = useState('');
  const [aiInsightsLoading, setAiInsightsLoading] = useState(false);

  const [aiReport, setAiReport] = useState('');
  const [aiReportError, setAiReportError] = useState('');
  const [aiReportLoading, setAiReportLoading] = useState(false);

  const [newHostel, setNewHostel] = useState({
    code: 'H11',
    name: '',
    type: 'Men' as 'Men' | 'Women' | 'Co-Ed Postgraduate',
    location: '',
    zone: 'North Campus',
    capacity: 100,
    monthlyFee: 6500,
    facilities: 'Wi-Fi, Security, Study Hall',
    foodPlan: 'Standard 3-Meal Mess',
    description: '',
  });
  const [showAddHostel, setShowAddHostel] = useState(false);

  const [newWarden, setNewWarden] = useState({
    fullName: '',
    email: '',
    phone: '',
    hostelId: state.hostels[0]?.id || 'h-01',
    officeHours: '9:00 AM – 6:00 PM',
  });
  const [showAddWarden, setShowAddWarden] = useState(false);

  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    body: '',
    priority: 'Standard' as 'Standard' | 'Important',
    hostelId: 'all',
  });

  const [settingsForm, setSettingsForm] = useState(state.settings);

  const stats = useMemo(() => {
    const totalCapacity = state.hostels.reduce((s, h) => s + h.capacity, 0);
    const totalOccupied = state.hostels.reduce((s, h) => s + h.occupied, 0);
    const pendingJoining = state.joiningRequests.filter((j) => j.status === 'Pending' || j.status === 'Under Review').length;
    const pendingTransfers = state.transferRequests.filter((t) => t.status === 'Pending' || t.status === 'Under Review').length;
    const resolvedComplaints = state.complaints.filter((c) => c.status === 'Resolved').length;
    const collectedPayments = state.payments.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0);
    const pendingPayments = state.payments.filter((p) => p.status !== 'Paid').reduce((s, p) => s + p.amount, 0);
    return {
      totalCapacity,
      totalOccupied,
      occupancyPct: totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0,
      pendingJoining,
      pendingTransfers,
      resolvedComplaints,
      collectedPayments,
      pendingPayments,
    };
  }, [state]);

  const occupancyChartData = useMemo(
    () =>
      state.hostels.map((h) => ({
        name: h.code,
        fullName: h.name,
        Occupied: h.occupied,
        Available: Math.max(0, h.capacity - h.occupied),
      })),
    [state.hostels]
  );

  const complaintCategoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    state.complaints.forEach((c) => {
      counts[c.category] = (counts[c.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [state.complaints]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return state.students.filter((s) => {
      const matchHostel = studentHostelFilter === 'all' || s.currentHostelId === studentHostelFilter;
      const matchQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.permanentStudentId.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q);
      return matchHostel && matchQuery;
    });
  }, [state.students, studentQuery, studentHostelFilter]);

  const filteredComplaints = useMemo(() => {
    return state.complaints.filter((c) => {
      const matchH = complaintHostelFilter === 'all' || c.hostelId === complaintHostelFilter;
      const matchC = complaintCatFilter === 'all' || c.category === complaintCatFilter;
      return matchH && matchC;
    });
  }, [state.complaints, complaintHostelFilter, complaintCatFilter]);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'hostels', label: 'Hostels', icon: Building2, badge: state.hostels.length },
    { id: 'wardens', label: 'Wardens', icon: UserCheck },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'joining', label: 'Joining Monitor', icon: ShieldAlert, badge: stats.pendingJoining },
    { id: 'transfers', label: 'Transfer Monitor', icon: ArrowLeftRight, badge: stats.pendingTransfers },
    { id: 'complaints', label: 'Complaints', icon: AlertTriangle, badge: state.complaints.filter((c) => c.status !== 'Resolved').length },
    { id: 'payments', label: 'Financial Reports', icon: CreditCard },
    { id: 'analytics', label: 'Analytics & AI', icon: BarChart3 },
    { id: 'settings', label: 'Settings & Export', icon: Settings },
    { id: 'php-export', label: 'PHP & SQL Files', icon: FileCode2 },
  ];

  const runAiInsights = async () => {
    setAiInsightsLoading(true);
    setAiInsightsError('');
    try {
      const resp = await fetch('/api/ai/hostel-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaints: state.complaints.map((c) => ({
            hostelName: c.hostelName,
            category: c.category,
            status: c.status,
            priority: c.priority,
            title: c.title,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setAiInsightsError(data.error || 'AI insights unavailable.');
      else setAiInsights(data.insights);
    } catch {
      setAiInsightsError('Could not reach Gemini proxy endpoint.');
    } finally {
      setAiInsightsLoading(false);
    }
  };

  const runAiManagementReport = async () => {
    setAiReportLoading(true);
    setAiReportError('');
    try {
      const resp = await fetch('/api/ai/management-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stats: {
            totalHostels: state.hostels.length,
            totalCapacity: stats.totalCapacity,
            totalOccupied: stats.totalOccupied,
            occupancyPercent: stats.occupancyPct,
            trackedStudents: state.students.length,
            pendingJoining: stats.pendingJoining,
            pendingTransfers: stats.pendingTransfers,
            totalComplaints: state.complaints.length,
            resolvedComplaints: stats.resolvedComplaints,
            escalatedComplaints: state.complaints.filter((c) => c.status === 'Escalated').length,
            collectedPaymentsINR: stats.collectedPayments,
            pendingPaymentsINR: stats.pendingPayments,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setAiReportError(data.error || 'Report summary unavailable.');
      else setAiReport(data.report);
    } catch {
      setAiReportError('Could not reach Gemini proxy endpoint.');
    } finally {
      setAiReportLoading(false);
    }
  };

  const handleAddHostel = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addHostel({
      code: newHostel.code.trim().toUpperCase(),
      name: newHostel.name.trim(),
      type: newHostel.type,
      location: newHostel.location.trim(),
      zone: newHostel.zone,
      capacity: Number(newHostel.capacity),
      monthlyFee: Number(newHostel.monthlyFee),
      facilities: newHostel.facilities.split(',').map((s) => s.trim()).filter(Boolean),
      foodPlan: newHostel.foodPlan,
      status: 'Active',
      imageSlot: 'campus',
      description: newHostel.description.trim() || 'Connected HOSTEL 360 residence.',
    });
    onToast(res.ok ? 'success' : 'error', res.message);
    if (res.ok) setShowAddHostel(false);
  };

  const handleAddWarden = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addWarden(newWarden);
    onToast(res.ok ? 'success' : 'error', res.message);
    if (res.ok) {
      setShowAddWarden(false);
      setNewWarden({ fullName: '', email: '', phone: '', hostelId: state.hostels[0]?.id || 'h-01', officeHours: '9:00 AM – 6:00 PM' });
    }
  };

  const exportFinancialCsv = () => {
    exportToCsv(
      'hostel360_financial_report.csv',
      ['Receipt', 'Student ID', 'Student Name', 'Hostel', 'Month', 'Fee Type', 'Amount (INR)', 'Due Date', 'Paid Date', 'Status'],
      state.payments.map((p) => [p.receiptNumber, p.permanentStudentId, p.studentName, p.hostelName, p.billingMonth, p.feeType, p.amount, p.dueDate, p.paidDate || '', p.status])
    );
    onToast('success', 'Downloaded hostel360_financial_report.csv.');
  };

  return (
    <DashboardLayout
      roleLabel="Union Leader · Super Admin"
      contextSubtitle={`Central Control · ${state.hostels.length} Hostels`}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      onOpenAssistant={onOpenAssistant}
      onToast={onToast}
    >
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Centralized Network Overview</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Live operational summary across all connected hostels (interactive demo dataset).
              </p>
            </div>
            <button
              onClick={() => setTab('analytics')}
              className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold whitespace-nowrap self-start"
            >
              Open Analytics & AI Briefing
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Hostels" value={state.hostels.length} subtext={`${stats.totalOccupied}/${stats.totalCapacity} beds occupied`} />
            <KpiCard label="Network Occupancy" value={`${stats.occupancyPct}%`} subtext={`${stats.totalCapacity - stats.totalOccupied} seats available`} />
            <KpiCard label="Pending Transfers" value={stats.pendingTransfers} subtext={`${stats.pendingJoining} pending admissions`} />
            <KpiCard label="Collected Payments" value={`₹${stats.collectedPayments.toLocaleString('en-IN')}`} subtext={`₹${stats.pendingPayments.toLocaleString('en-IN')} pending/overdue`} />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Tracked Student Profiles" value={state.students.length} subtext="Unique permanent IDs" />
            <KpiCard label="Active Wardens" value={state.wardens.filter((w) => w.active).length} subtext="Assigned to hostels" />
            <KpiCard label="Total Complaints" value={state.complaints.length} subtext={`${state.complaints.filter((c) => c.status === 'Escalated').length} escalated`} />
            <KpiCard label="Resolved Complaints" value={stats.resolvedComplaints} subtext={`${state.complaints.length - stats.resolvedComplaints} open`} />
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-bold text-[#142B4A] dark:text-white mb-4">Hostel-wise Occupancy vs Available Beds</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={occupancyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="Occupied" stackId="a" fill="#142B4A" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Available" stackId="a" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="lg:col-span-4 bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-bold text-[#142B4A] dark:text-white mb-4">Complaints by Category</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={complaintCategoryData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>
                      {complaintCategoryData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs mt-2">
                {complaintCategoryData.map((c, idx) => (
                  <div key={c.name} className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }} />
                      {c.name}
                    </span>
                    <span className="font-mono tabular-nums">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-bold text-[#142B4A] dark:text-white">Recent Audit Activity</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="text-left px-5 py-2.5 font-medium">Timestamp</th>
                    <th className="text-left px-5 py-2.5 font-medium">Actor</th>
                    <th className="text-left px-5 py-2.5 font-medium">Action</th>
                    <th className="text-left px-5 py-2.5 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.activityLogs.slice(0, 6).map((log) => (
                    <tr key={log.id}>
                      <td className="px-5 py-3 text-xs font-mono text-slate-500 whitespace-nowrap">{log.timestamp}</td>
                      <td className="px-5 py-3 font-medium text-[#142B4A] dark:text-white whitespace-nowrap">{log.actorName}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{log.action}</td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'hostels' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Hostel Management</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Manage capacity, assigned wardens, and operational safeguards.</p>
            </div>
            <button
              onClick={() => setShowAddHostel((v) => !v)}
              className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Hostel
            </button>
          </div>

          {showAddHostel && (
            <form onSubmit={handleAddHostel} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-3 gap-4">
              <input required placeholder="Code (e.g. H11)" value={newHostel.code} onChange={(e) => setNewHostel({ ...newHostel, code: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <input required placeholder="Hostel Name" value={newHostel.name} onChange={(e) => setNewHostel({ ...newHostel, name: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <select value={newHostel.type} onChange={(e) => setNewHostel({ ...newHostel, type: e.target.value as 'Men' | 'Women' | 'Co-Ed Postgraduate' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="Men">Men</option>
                <option value="Women">Women</option>
                <option value="Co-Ed Postgraduate">Co-Ed Postgraduate</option>
              </select>
              <input required placeholder="Location" value={newHostel.location} onChange={(e) => setNewHostel({ ...newHostel, location: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <input type="number" min={10} required placeholder="Capacity" value={newHostel.capacity} onChange={(e) => setNewHostel({ ...newHostel, capacity: Number(e.target.value) })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <input type="number" min={1000} required placeholder="Monthly Fee (INR)" value={newHostel.monthlyFee} onChange={(e) => setNewHostel({ ...newHostel, monthlyFee: Number(e.target.value) })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <input placeholder="Facilities (comma separated)" value={newHostel.facilities} onChange={(e) => setNewHostel({ ...newHostel, facilities: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={() => setShowAddHostel(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C]">Create</button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Hostel</th>
                    <th className="text-left px-5 py-3 font-medium">Zone / Type</th>
                    <th className="text-left px-5 py-3 font-medium">Warden</th>
                    <th className="text-right px-5 py-3 font-medium">Occupancy</th>
                    <th className="text-right px-5 py-3 font-medium">Fee</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">Safeguard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.hostels.map((h) => (
                    <tr key={h.id}>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#142B4A] dark:text-white">{h.name}</p>
                        <p className="text-xs text-slate-500 font-mono">{h.code}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">{h.zone} · {h.type}</td>
                      <td className="px-5 py-3 text-xs">{h.wardenName}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-xs">
                        {h.occupied}/{h.capacity}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-xs">
                        ₹{h.monthlyFee.toLocaleString('en-IN')}
                      </td>
                      <td className="px-5 py-3 text-xs"><StatusText status={h.status} /></td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={() => {
                            const res = deactivateHostel(h.id);
                            onToast(res.ok ? 'success' : 'error', res.message);
                          }}
                          className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600"
                        >
                          {h.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'wardens' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Warden Management</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Assign hostel administrators and manage account status.</p>
            </div>
            <button
              onClick={() => setShowAddWarden((v) => !v)}
              className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Warden
            </button>
          </div>

          {showAddWarden && (
            <form onSubmit={handleAddWarden} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-3 gap-4">
              <input required placeholder="Full Name" value={newWarden.fullName} onChange={(e) => setNewWarden({ ...newWarden, fullName: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <input required type="email" placeholder="Email Address" value={newWarden.email} onChange={(e) => setNewWarden({ ...newWarden, email: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <input required placeholder="Phone Number" value={newWarden.phone} onChange={(e) => setNewWarden({ ...newWarden, phone: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <select value={newWarden.hostelId} onChange={(e) => setNewWarden({ ...newWarden, hostelId: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                {state.hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
              <input placeholder="Office Hours" value={newWarden.officeHours} onChange={(e) => setNewWarden({ ...newWarden, officeHours: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={() => setShowAddWarden(false)} className="px-4 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C]">Add Warden</button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Warden</th>
                    <th className="text-left px-5 py-3 font-medium">Assigned Hostel</th>
                    <th className="text-left px-5 py-3 font-medium">Contact</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.wardens.map((w) => (
                    <tr key={w.id}>
                      <td className="px-5 py-3 font-semibold text-[#142B4A] dark:text-white">{w.fullName}</td>
                      <td className="px-5 py-3 text-xs">{w.hostelName}</td>
                      <td className="px-5 py-3 text-xs font-mono text-slate-500">{w.email} · {w.phone}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={w.active ? 'Active' : 'Inactive'} /></td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={() => {
                            const res = updateWarden(w.id, { active: !w.active });
                            onToast(res.ok ? 'success' : 'error', res.message);
                          }}
                          className="text-xs font-medium text-[#0D9488] hover:underline"
                        >
                          {w.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Centralized Student Registry</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Search across all 10 hostels by permanent Student ID, name, or email.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Search ID (H360-...) or name"
                  className="pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E]"
                />
              </div>
              <select
                value={studentHostelFilter}
                onChange={(e) => setStudentHostelFilter(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] px-3 py-2 text-sm"
              >
                <option value="all">All Hostels</option>
                {state.hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Permanent ID</th>
                    <th className="text-left px-5 py-3 font-medium">Student</th>
                    <th className="text-left px-5 py-3 font-medium">Current Hostel & Room</th>
                    <th className="text-left px-5 py-3 font-medium">Joining Date</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.map((s) => {
                    const hostel = state.hostels.find((h) => h.id === s.currentHostelId);
                    return (
                      <tr key={s.id}>
                        <td className="px-5 py-3 font-mono font-semibold text-xs text-[#142B4A] dark:text-[#2DD4BF]">{s.permanentStudentId}</td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-[#142B4A] dark:text-white">{s.fullName}</p>
                          <p className="text-xs text-slate-500">{s.department}</p>
                        </td>
                        <td className="px-5 py-3 text-xs">{hostel?.name} · Room {s.currentRoomNumber}</td>
                        <td className="px-5 py-3 font-mono text-xs">{s.joiningDate}</td>
                        <td className="px-5 py-3 text-xs"><StatusText status={s.status} /></td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => setSelectedStudent(s)}
                            className="text-xs font-semibold text-[#0D9488] hover:underline"
                          >
                            View Profile & Timeline
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedStudent && (
            <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
              <div className="w-full max-w-lg bg-white dark:bg-[#111B2E] h-full overflow-y-auto p-6 space-y-6 border-l border-slate-200 dark:border-slate-800">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#0D9488]">{selectedStudent.permanentStudentId}</p>
                    <h2 className="text-xl font-bold text-[#142B4A] dark:text-white">{selectedStudent.fullName}</h2>
                    <p className="text-xs text-slate-500">{selectedStudent.email} · {selectedStudent.phone}</p>
                  </div>
                  <button onClick={() => setSelectedStudent(null)} className="p-1.5 text-slate-500"><X className="w-4 h-4" /></button>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Hostel Stay History (Preserved)</h3>
                  <div className="space-y-3 border-l border-slate-200 dark:border-slate-700 pl-4">
                    {state.history
                      .filter((hh) => hh.studentId === selectedStudent.permanentStudentId)
                      .map((hh) => (
                        <div key={hh.id} className="text-xs">
                          <p className="font-semibold text-[#142B4A] dark:text-white">
                            {hh.hostelName} — Room {hh.roomNumber} (<StatusText status={hh.status} />)
                          </p>
                          <p className="font-mono text-slate-500">{hh.joiningDate} → {hh.leavingDate || 'Present'}</p>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5">{hh.transferReason}</p>
                        </div>
                      ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Payment Records</h3>
                  <div className="space-y-2">
                    {state.payments
                      .filter((p) => p.studentRecordId === selectedStudent.id)
                      .map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-100 dark:border-slate-800">
                          <span>{p.billingMonth} · {p.feeType}</span>
                          <span className="font-mono">₹{p.amount.toLocaleString('en-IN')} · <StatusText status={p.status} /></span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'joining' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Joining Request Monitoring</h1>
          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Applicant</th>
                    <th className="text-left px-5 py-3 font-medium">Preferred Hostel</th>
                    <th className="text-left px-5 py-3 font-medium">Submitted</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-left px-5 py-3 font-medium">Issued Permanent ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.joiningRequests.map((jr) => (
                    <tr key={jr.id}>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#142B4A] dark:text-white">{jr.fullName}</p>
                        <p className="text-xs text-slate-500">{jr.department} · {jr.email}</p>
                      </td>
                      <td className="px-5 py-3 text-xs">{state.hostels.find((h) => h.id === jr.preferredHostelId)?.name}</td>
                      <td className="px-5 py-3 text-xs font-mono">{jr.submittedAt}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={jr.status} /></td>
                      <td className="px-5 py-3 text-xs font-mono text-[#0D9488]">{jr.generatedStudentId || 'Pending warden approval'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'transfers' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Inter-Hostel Transfer Monitoring</h1>
          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Student ID</th>
                    <th className="text-left px-5 py-3 font-medium">Route</th>
                    <th className="text-left px-5 py-3 font-medium">Reason</th>
                    <th className="text-left px-5 py-3 font-medium">Submitted</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.transferRequests.map((tr) => (
                    <tr key={tr.id}>
                      <td className="px-5 py-3">
                        <p className="font-mono font-semibold text-xs text-[#142B4A] dark:text-[#2DD4BF]">{tr.permanentStudentId}</p>
                        <p className="text-xs text-slate-500">{tr.studentName}</p>
                      </td>
                      <td className="px-5 py-3 text-xs">{tr.sourceHostelName} → <span className="font-semibold">{tr.destinationHostelName}</span></td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300 max-w-xs">{tr.reason}</td>
                      <td className="px-5 py-3 text-xs font-mono">{tr.submittedAt}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={tr.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Network Complaint Monitoring</h1>
            <div className="flex flex-wrap gap-2">
              <select value={complaintHostelFilter} onChange={(e) => setComplaintHostelFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] px-3 py-2 text-xs">
                <option value="all">All Hostels</option>
                {state.hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
              <select value={complaintCatFilter} onChange={(e) => setComplaintCatFilter(e.target.value)} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E] px-3 py-2 text-xs">
                <option value="all">All Categories</option>
                {(['Food', 'Cleanliness', 'Maintenance', 'Facilities', 'Security', 'Other'] as ComplaintCategory[]).map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Ticket / Hostel</th>
                    <th className="text-left px-5 py-3 font-medium">Issue</th>
                    <th className="text-left px-5 py-3 font-medium">Category</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredComplaints.map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-3 text-xs">
                        <p className="font-mono font-semibold text-[#142B4A] dark:text-white">{c.id}</p>
                        <p className="text-slate-500">{c.hostelName} · {c.roomNumber}</p>
                      </td>
                      <td className="px-5 py-3 text-xs max-w-sm">
                        <p className="font-semibold text-[#142B4A] dark:text-white">{c.title}</p>
                        <p className="text-slate-500 mt-0.5">{c.description}</p>
                      </td>
                      <td className="px-5 py-3 text-xs">{c.category} · {c.priority}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={c.status} /></td>
                      <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                        {c.status !== 'Resolved' && c.status !== 'Escalated' && (
                          <button
                            onClick={() => {
                              const res = escalateComplaint(c.id);
                              onToast(res.ok ? 'success' : 'error', res.message);
                            }}
                            className="text-xs font-semibold text-rose-600 hover:underline"
                          >
                            Escalate
                          </button>
                        )}
                        {c.status !== 'Resolved' && (
                          <button
                            onClick={() => {
                              const res = updateComplaint(c.id, 'Resolved', 'Closed under Union Leader oversight.');
                              onToast(res.ok ? 'success' : 'error', res.message);
                            }}
                            className="text-xs font-semibold text-[#0D9488] hover:underline"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Financial Reports</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Network-wide fee ledger across all 10 connected hostels.</p>
            </div>
            <button
              onClick={exportFinancialCsv}
              className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Download CSV Report
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <KpiCard label="Total Collected" value={`₹${stats.collectedPayments.toLocaleString('en-IN')}`} />
            <KpiCard label="Pending / Overdue" value={`₹${stats.pendingPayments.toLocaleString('en-IN')}`} />
            <KpiCard label="Total Ledger Entries" value={state.payments.length} />
          </div>

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Receipt</th>
                    <th className="text-left px-5 py-3 font-medium">Student</th>
                    <th className="text-left px-5 py-3 font-medium">Hostel</th>
                    <th className="text-left px-5 py-3 font-medium">Billing</th>
                    <th className="text-right px-5 py-3 font-medium">Amount</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 font-mono text-xs">{p.receiptNumber}</td>
                      <td className="px-5 py-3 text-xs">
                        <p className="font-semibold text-[#142B4A] dark:text-white">{p.studentName}</p>
                        <p className="font-mono text-slate-500">{p.permanentStudentId}</p>
                      </td>
                      <td className="px-5 py-3 text-xs">{p.hostelName}</td>
                      <td className="px-5 py-3 text-xs">{p.billingMonth} · {p.feeType}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-xs">₹{p.amount.toLocaleString('en-IN')}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Analytics & Gemini AI Briefings</h1>
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#142B4A] dark:text-white">AI Hostel Insights (Anonymized)</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Identifies frequently reported issue patterns without sending student PII.</p>
                </div>
                <button
                  onClick={runAiInsights}
                  disabled={aiInsightsLoading}
                  className="px-3.5 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold shrink-0 inline-flex items-center gap-1.5"
                >
                  {aiInsightsLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Generate Insights
                </button>
              </div>
              {aiInsightsError && <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3 rounded-lg border border-amber-200 dark:border-amber-800">{aiInsightsError}</p>}
              {aiInsights ? (
                <div className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-lg">{aiInsights}</div>
              ) : (
                <p className="text-xs text-slate-500">Click Generate Insights to analyze current complaint trends through the server-side Gemini endpoint.</p>
              )}
            </div>

            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#142B4A] dark:text-white">AI Management Report Summary</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Executive briefing generated from aggregate network metrics.</p>
                </div>
                <button
                  onClick={runAiManagementReport}
                  disabled={aiReportLoading}
                  className="px-3.5 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold shrink-0 inline-flex items-center gap-1.5"
                >
                  {aiReportLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Summarize Report
                </button>
              </div>
              {aiReportError && <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3 rounded-lg border border-amber-200 dark:border-amber-800">{aiReportError}</p>}
              {aiReport ? (
                <div className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-lg">{aiReport}</div>
              ) : (
                <p className="text-xs text-slate-500">Click Summarize Report to produce an executive overview of occupancy, transfers, and fee health.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">System Settings & Announcements</h1>
          <div className="grid lg:grid-cols-2 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = updateSettings(settingsForm);
                onToast(res.ok ? 'success' : 'error', res.message);
              }}
              className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#142B4A] dark:text-white">Network Configuration</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Network Name</label>
                  <input value={settingsForm.networkName} onChange={(e) => setSettingsForm({ ...settingsForm, networkName: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Student ID Prefix</label>
                  <input value={settingsForm.idPrefix} onChange={(e) => setSettingsForm({ ...settingsForm, idPrefix: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Academic Year</label>
                  <input value={settingsForm.academicYear} onChange={(e) => setSettingsForm({ ...settingsForm, academicYear: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Support Email</label>
                  <input value={settingsForm.supportEmail} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoState();
                    onToast('info', 'Sandbox reset to initial demo dataset.');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Data
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold">
                  Save Settings
                </button>
              </div>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = createAnnouncement(announcementForm);
                onToast(res.ok ? 'success' : 'error', res.message);
                if (res.ok) setAnnouncementForm({ title: '', body: '', priority: 'Standard', hostelId: 'all' });
              }}
              className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#142B4A] dark:text-white">Broadcast Network Announcement</h2>
              <input required placeholder="Announcement Title" value={announcementForm.title} onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <select value={announcementForm.hostelId} onChange={(e) => setAnnouncementForm({ ...announcementForm, hostelId: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="all">All 10 Hostels</option>
                  {state.hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
                <select value={announcementForm.priority} onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value as 'Standard' | 'Important' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="Standard">Standard</option>
                  <option value="Important">Important</option>
                </select>
              </div>
              <textarea required rows={3} placeholder="Write announcement message..." value={announcementForm.body} onChange={(e) => setAnnouncementForm({ ...announcementForm, body: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold">
                Publish Announcement
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'php-export' && <PhpExportPanel />}
    </DashboardLayout>
  );
}
