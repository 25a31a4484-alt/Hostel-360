import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Building2,
  CreditCard,
  History,
  IdCard,
  LayoutDashboard,
  Loader2,
  Printer,
  Star,
  User,
} from 'lucide-react';
import { useHostel } from '../../context/HostelContext';
import { DashboardLayout, NavItem } from './DashboardLayout';
import { KpiCard, SafeImage, StatusText } from '../common/BrandPrimitives';
import { ComplaintCategory, PaymentRecord, PriorityLevel } from '../../types/hostel';

interface Props {
  onOpenAssistant: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function StudentDashboard({ onOpenAssistant, onToast }: Props) {
  const {
    state,
    currentUser,
    submitTransferRequest,
    submitComplaint,
    submitReview,
    updateStudentProfile,
    visibleNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useHostel();

  const student = state.students.find((s) => s.id === currentUser?.studentRecordId);
  const hostel = state.hostels.find((h) => h.id === student?.currentHostelId);

  const [tab, setTab] = useState('overview');
  const [profileForm, setProfileForm] = useState({
    phone: student?.phone || '',
    emergencyContactName: student?.emergencyContactName || '',
    emergencyContactPhone: student?.emergencyContactPhone || '',
    homeCity: student?.homeCity || '',
  });

  const [transferForm, setTransferForm] = useState({
    destinationHostelId: state.hostels.find((h) => h.id !== student?.currentHostelId)?.id || 'h-02',
    reason: '',
  });

  const [complaintForm, setComplaintForm] = useState({
    title: '',
    category: 'Maintenance' as ComplaintCategory,
    priority: 'Medium' as PriorityLevel,
    description: '',
    attachmentName: '',
    aiClassified: false,
  });
  const [aiClassifying, setAiClassifying] = useState(false);
  const [aiRationale, setAiRationale] = useState('');

  const [reviewForm, setReviewForm] = useState({
    foodRating: 4,
    cleanlinessRating: 4,
    facilityRating: 4,
    comment: '',
  });

  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);

  const myHistory = useMemo(
    () => state.history.filter((hh) => hh.studentId === student?.permanentStudentId),
    [state.history, student]
  );
  const myTransfers = useMemo(
    () => state.transferRequests.filter((t) => t.studentRecordId === student?.id),
    [state.transferRequests, student]
  );
  const myComplaints = useMemo(
    () => state.complaints.filter((c) => c.studentRecordId === student?.id),
    [state.complaints, student]
  );
  const myPayments = useMemo(
    () => state.payments.filter((p) => p.studentRecordId === student?.id),
    [state.payments, student]
  );
  const myReviews = useMemo(
    () => state.reviews.filter((r) => r.studentRecordId === student?.id),
    [state.reviews, student]
  );
  const hostelAnnouncements = useMemo(
    () => state.announcements.filter((a) => a.hostelId === student?.currentHostelId || a.hostelId === 'all'),
    [state.announcements, student]
  );

  const pendingFees = myPayments.filter((p) => p.status !== 'Paid').reduce((s, p) => s + p.amount, 0);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'id-card', label: 'Digital Student ID', icon: IdCard },
    { id: 'my-hostel', label: 'My Hostel', icon: Building2 },
    { id: 'transfer', label: 'Transfer Hostel', icon: ArrowLeftRight },
    { id: 'complaints', label: 'Complaints', icon: AlertTriangle },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotificationCount },
    { id: 'history', label: 'Hostel History', icon: History },
  ];

  const handleAiCategorize = async () => {
    if (!complaintForm.title.trim() && !complaintForm.description.trim()) {
      onToast('error', 'Enter a complaint title or description first.');
      return;
    }
    setAiClassifying(true);
    setAiRationale('');
    try {
      const resp = await fetch('/api/ai/categorize-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: complaintForm.title,
          description: complaintForm.description,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        onToast('error', data.error || 'Gemini auto-categorization unavailable.');
      } else {
        setComplaintForm((prev) => ({
          ...prev,
          category: data.category,
          priority: data.priority,
          aiClassified: true,
        }));
        setAiRationale(data.rationale || '');
        onToast('success', `Suggested category: ${data.category} (${data.priority} priority).`);
      }
    } catch {
      onToast('error', 'Could not reach the categorization service.');
    } finally {
      setAiClassifying(false);
    }
  };

  if (!student || !hostel) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 text-center">
        <p className="text-sm text-slate-600">Student profile record is pending activation by the warden.</p>
      </div>
    );
  }

  // QR code payload intentionally carries ONLY non-sensitive public verification ID and token
  const qrPayload = JSON.stringify({
    network: 'HOSTEL360',
    id: student.permanentStudentId,
    token: student.verificationToken,
  });

  return (
    <DashboardLayout
      roleLabel="Student Resident"
      contextSubtitle={`${student.permanentStudentId} · ${hostel.name}`}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      onOpenAssistant={onOpenAssistant}
      onToast={onToast}
    >
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-[#142B4A] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#2DD4BF]">Permanent Student ID: {student.permanentStudentId}</p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold">Welcome back, {student.fullName}</h1>
              <p className="mt-1 text-sm text-slate-200">
                {hostel.name} · Room {student.currentRoomNumber} · Joined {student.joiningDate}
              </p>
            </div>
            <button
              onClick={() => setTab('id-card')}
              className="px-4 py-2.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#0B192C] text-xs font-semibold whitespace-nowrap self-start sm:self-center"
            >
              Open Digital ID Card
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Current Hostel" value={hostel.code} subtext={hostel.name} />
            <KpiCard label="Room Number" value={student.currentRoomNumber} subtext="Active allocation" />
            <KpiCard label="Pending Dues" value={`₹${pendingFees.toLocaleString('en-IN')}`} subtext={pendingFees === 0 ? 'All dues clear' : 'Review Payments tab'} />
            <KpiCard label="Hostel Stays Recorded" value={myHistory.length} subtext="ID unchanged across transfers" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-bold text-[#142B4A] dark:text-white mb-3">Recent Hostel Announcements</h2>
              <div className="space-y-3">
                {hostelAnnouncements.slice(0, 3).map((a) => (
                  <div key={a.id} className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                    <p className="text-xs text-slate-500">{a.createdAt} · {a.hostelName}</p>
                    <p className="text-sm font-semibold text-[#142B4A] dark:text-white">{a.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h2 className="text-sm font-bold text-[#142B4A] dark:text-white mb-3">Recent Complaint Status</h2>
              {myComplaints.length === 0 ? (
                <p className="text-xs text-slate-500">You have not filed any complaints.</p>
              ) : (
                <div className="space-y-3">
                  {myComplaints.slice(0, 3).map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <div>
                        <p className="font-semibold text-[#142B4A] dark:text-white">{c.title}</p>
                        <p className="text-slate-500">{c.category} · {c.updatedAt}</p>
                      </div>
                      <StatusText status={c.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="max-w-3xl space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">My Resident Profile</h1>
          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                <SafeImage src={student.photoUrl} alt={student.fullName} fallbackTitle={student.fullName.slice(0, 2)} className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-xs font-mono font-semibold text-[#0D9488]">{student.permanentStudentId}</p>
                <h2 className="text-lg font-bold text-[#142B4A] dark:text-white">{student.fullName}</h2>
                <p className="text-xs text-slate-500">{student.department} · {student.yearOfStudy} · {hostel.name}</p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = updateStudentProfile(student.id, profileForm);
                onToast('success', res.message);
              }}
              className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800"
            >
              <div>
                <label className="block text-xs font-medium mb-1">Phone Number</label>
                <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Home City</label>
                <input value={profileForm.homeCity} onChange={(e) => setProfileForm({ ...profileForm, homeCity: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Emergency Contact Name</label>
                <input value={profileForm.emergencyContactName} onChange={(e) => setProfileForm({ ...profileForm, emergencyContactName: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Emergency Contact Phone</label>
                <input value={profileForm.emergencyContactPhone} onChange={(e) => setProfileForm({ ...profileForm, emergencyContactPhone: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold">
                  Save Contact Updates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {tab === 'id-card' && (
        <div className="max-w-2xl space-y-5">
          <div className="flex items-center justify-between no-print">
            <div>
              <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Digital Student ID Card</h1>
              <p className="text-xs text-slate-500">QR code encodes only your non-sensitive verification token and permanent ID.</p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#14B8A6]"
            >
              <Printer className="w-4 h-4" />
              Print Card
            </button>
          </div>

          <div className="bg-white dark:bg-[#111B2E] border-2 border-[#142B4A] rounded-2xl overflow-hidden shadow-sm max-w-md">
            <div className="bg-[#142B4A] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#2DD4BF]">HOSTEL 360</p>
                <p className="text-[11px] text-slate-300">Official Connected Resident Card</p>
              </div>
              <span className="text-xs font-mono font-semibold">{hostel.code}</span>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                  <SafeImage src={student.photoUrl} alt={student.fullName} fallbackTitle={student.fullName.slice(0, 2)} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#142B4A] dark:text-white leading-tight">{student.fullName}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{student.department}</p>
                  <p className="mt-1.5 text-xs font-semibold"><StatusText status={student.status} /></p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-slate-500">Permanent Student ID</p>
                  <p className="font-mono font-bold text-[#142B4A] dark:text-[#2DD4BF] mt-0.5">{student.permanentStudentId}</p>
                </div>
                <div>
                  <p className="text-slate-500">Room Number</p>
                  <p className="font-mono font-bold text-[#142B4A] dark:text-white mt-0.5">{student.currentRoomNumber}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500">Current Hostel</p>
                  <p className="font-semibold text-[#142B4A] dark:text-white mt-0.5">{hostel.name} — {hostel.zone}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                <div className="text-[11px] text-slate-500 leading-relaxed">
                  <p className="font-semibold text-[#142B4A] dark:text-white">Secure Verification Token</p>
                  <p className="font-mono mt-0.5">{student.verificationToken}</p>
                  <p className="mt-1">No phone, email, or personal address exposed in QR payload.</p>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shrink-0">
                  <QRCodeSVG value={qrPayload} size={84} level="M" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'my-hostel' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">{hostel.name}</h1>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 text-sm">
              <p><span className="font-semibold text-[#142B4A] dark:text-white">Location:</span> {hostel.location}</p>
              <p><span className="font-semibold text-[#142B4A] dark:text-white">Allocated Room:</span> <span className="font-mono">{student.currentRoomNumber}</span></p>
              <p><span className="font-semibold text-[#142B4A] dark:text-white">Warden:</span> {hostel.wardenName}</p>
              <p><span className="font-semibold text-[#142B4A] dark:text-white">Warden Contact:</span> {hostel.wardenEmail} · {hostel.wardenPhone}</p>
              <p><span className="font-semibold text-[#142B4A] dark:text-white">Dining Plan:</span> {hostel.foodPlan}</p>
              <p><span className="font-semibold text-[#142B4A] dark:text-white">Facilities:</span> {hostel.facilities.join(' · ')}</p>
            </div>
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#142B4A] dark:text-white">Announcements</h2>
              {hostelAnnouncements.map((a) => (
                <div key={a.id} className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 text-xs">
                  <p className="font-semibold text-[#142B4A] dark:text-white">{a.title}</p>
                  <p className="text-slate-500">{a.createdAt} · {a.authorName}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{a.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'transfer' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Transfer Hostel</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your permanent Student ID <span className="font-mono font-semibold text-[#0D9488]">{student.permanentStudentId}</span> stays unchanged when transferring between any of the 10 connected hostels.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = submitTransferRequest(transferForm.destinationHostelId, transferForm.reason);
              onToast(res.ok ? 'success' : 'error', res.message);
              if (res.ok) setTransferForm({ ...transferForm, reason: '' });
            }}
            className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 max-w-2xl"
          >
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Current Hostel (Read-only)</label>
                <input disabled value={`${hostel.name} (${student.currentRoomNumber})`} className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-sm text-slate-600 dark:text-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Destination Hostel</label>
                <select
                  value={transferForm.destinationHostelId}
                  onChange={(e) => setTransferForm({ ...transferForm, destinationHostelId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  {state.hostels
                    .filter((h) => h.id !== student.currentHostelId)
                    .map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({Math.max(0, h.capacity - h.occupied)} seats free)
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Transfer Reason</label>
              <textarea
                rows={3}
                required
                placeholder="Explain why you are requesting a transfer (e.g. proximity to lab, research room requirement)..."
                value={transferForm.reason}
                onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold">
              Submit Transfer Request
            </button>
          </form>

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-[#142B4A] dark:text-white">My Transfer Requests</h2>
            {myTransfers.length === 0 ? (
              <p className="text-xs text-slate-500">No transfer applications submitted yet.</p>
            ) : (
              myTransfers.map((tr) => (
                <div key={tr.id} className="py-3 border-b border-slate-100 dark:border-slate-800 last:border-0 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#142B4A] dark:text-white">
                      {tr.sourceHostelName} → {tr.destinationHostelName}
                    </span>
                    <StatusText status={tr.status} />
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{tr.reason}</p>
                  <p className="font-mono text-slate-500">
                    ID retained: {tr.permanentStudentId} · Submitted {tr.submittedAt}
                    {tr.allocatedRoomNumber ? ` · New Room: ${tr.allocatedRoomNumber}` : ''}
                  </p>
                  {tr.remarks && <p className="text-[#0D9488]">Warden remarks: {tr.remarks}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Submit & Track Complaints</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = submitComplaint(complaintForm);
              onToast(res.ok ? 'success' : 'error', res.message);
              if (res.ok) {
                setComplaintForm({ title: '', category: 'Maintenance', priority: 'Medium', description: '', attachmentName: '', aiClassified: false });
                setAiRationale('');
              }
            }}
            className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 max-w-2xl"
          >
            <input
              required
              placeholder="Complaint Title (e.g., Water cooler not working on floor 2)"
              value={complaintForm.title}
              onChange={(e) => setComplaintForm({ ...complaintForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Describe the issue clearly..."
              value={complaintForm.description}
              onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAiCategorize}
                disabled={aiClassifying}
                className="px-3.5 py-2 rounded-lg border border-[#14B8A6] text-[#0D9488] dark:text-[#2DD4BF] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {aiClassifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Auto-Categorize with AI
              </button>
              <select value={complaintForm.category} onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value as ComplaintCategory })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs">
                {(['Food', 'Cleanliness', 'Maintenance', 'Facilities', 'Security', 'Other'] as ComplaintCategory[]).map((cat) => <option key={cat}>{cat}</option>)}
              </select>
              <select value={complaintForm.priority} onChange={(e) => setComplaintForm({ ...complaintForm, priority: e.target.value as PriorityLevel })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs">
                {(['Low', 'Medium', 'High', 'Urgent'] as PriorityLevel[]).map((pr) => <option key={pr}>{pr}</option>)}
              </select>
            </div>
            {aiRationale && <p className="text-xs text-[#0D9488]">AI suggestion rationale: {aiRationale}</p>}
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold">
              Submit Complaint
            </button>
          </form>

          <div className="space-y-3">
            {myComplaints.map((c) => (
              <div key={c.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-slate-500">{c.id} · {c.category} · {c.priority} · {c.createdAt}</span>
                  <StatusText status={c.status} />
                </div>
                <h3 className="text-sm font-bold text-[#142B4A] dark:text-white">{c.title}</h3>
                <p className="text-slate-600 dark:text-slate-300">{c.description}</p>
                {c.wardenRemarks && <p className="text-[#0D9488] pt-1">Warden update: {c.wardenRemarks}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">My Payments & Receipts</h1>
          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Receipt</th>
                    <th className="text-left px-5 py-3 font-medium">Billing Month</th>
                    <th className="text-left px-5 py-3 font-medium">Fee Type</th>
                    <th className="text-right px-5 py-3 font-medium">Amount</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {myPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 font-mono text-xs">{p.receiptNumber}</td>
                      <td className="px-5 py-3 text-xs">{p.billingMonth}</td>
                      <td className="px-5 py-3 text-xs">{p.feeType}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-xs">₹{p.amount.toLocaleString('en-IN')}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={p.status} /></td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={() => setActiveReceipt(p)}
                          className="text-xs font-semibold text-[#0D9488] hover:underline"
                        >
                          View Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {activeReceipt && (
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <p className="text-xs font-mono text-[#0D9488]">HOSTEL 360 RECEIPT</p>
                  <h3 className="text-base font-bold text-[#142B4A] dark:text-white">{activeReceipt.receiptNumber}</h3>
                </div>
                <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium no-print">
                  Print
                </button>
              </div>
              <div className="text-xs space-y-1.5">
                <p><span className="text-slate-500">Student:</span> {activeReceipt.studentName} ({activeReceipt.permanentStudentId})</p>
                <p><span className="text-slate-500">Hostel:</span> {activeReceipt.hostelName}</p>
                <p><span className="text-slate-500">Period:</span> {activeReceipt.billingMonth} · {activeReceipt.feeType}</p>
                <p><span className="text-slate-500">Amount:</span> <span className="font-mono font-bold">₹{activeReceipt.amount.toLocaleString('en-IN')}</span></p>
                <p><span className="text-slate-500">Status:</span> <StatusText status={activeReceipt.status} /> {activeReceipt.paidDate ? `(${activeReceipt.paidDate}, ${activeReceipt.method})` : `(Due ${activeReceipt.dueDate})`}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Reviews & Ratings</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = submitReview(reviewForm);
              onToast(res.ok ? 'success' : 'error', res.message);
              if (res.ok) setReviewForm({ ...reviewForm, comment: '' });
            }}
            className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 max-w-2xl"
          >
            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              {(['foodRating', 'cleanlinessRating', 'facilityRating'] as const).map((field) => (
                <div key={field}>
                  <label className="block font-medium mb-1 capitalize">{field.replace('Rating', '')} (1–5)</label>
                  <select
                    value={reviewForm[field]}
                    onChange={(e) => setReviewForm({ ...reviewForm, [field]: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                  </select>
                </div>
              ))}
            </div>
            <textarea required rows={3} placeholder="Share constructive feedback on food, cleanliness, or facilities..." value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold">
              Submit Feedback
            </button>
          </form>

          <div className="space-y-3">
            {myReviews.map((r) => (
              <div key={r.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-xs space-y-1.5">
                <p className="font-mono text-slate-500">{r.hostelName} · Food {r.foodRating}/5 · Cleanliness {r.cleanlinessRating}/5 · Facilities {r.facilityRating}/5</p>
                <p className="text-sm text-slate-700 dark:text-slate-200">{r.comment}</p>
                {r.wardenResponse && <p className="text-[#0D9488] pt-1">Warden reply: {r.wardenResponse}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Notifications</h1>
            <button onClick={markAllNotificationsRead} className="text-xs font-semibold text-[#0D9488] hover:underline">
              Mark all as read
            </button>
          </div>
          <div className="space-y-3">
            {visibleNotifications.map((n) => {
              const unread = currentUser ? !n.readBy.includes(currentUser.id) : false;
              return (
                <button
                  key={n.id}
                  onClick={() => markNotificationRead(n.id)}
                  className={`w-full text-left bg-white dark:bg-[#111B2E] border rounded-xl p-4 transition-colors ${
                    unread ? 'border-[#14B8A6]' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className={unread ? 'font-semibold text-[#0D9488]' : ''}>{n.category}</span>
                    <span className="font-mono">{n.createdAt}</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#142B4A] dark:text-white">{n.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-6 max-w-3xl">
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Chronological Hostel History</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Every residence stay under permanent ID <span className="font-mono font-semibold text-[#0D9488]">{student.permanentStudentId}</span> is permanently preserved.
            </p>
          </div>
          <div className="space-y-4">
            {myHistory.map((hh) => (
              <div key={hh.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#142B4A] dark:text-white">{hh.hostelName} — Room {hh.roomNumber}</h3>
                  <StatusText status={hh.status} />
                </div>
                <p className="text-xs font-mono text-slate-500">
                  {hh.joiningDate} → {hh.leavingDate || 'Current Stay'} · Approved by {hh.approvedBy}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{hh.transferReason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
