import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BedDouble,
  CreditCard,
  LayoutDashboard,
  Loader2,
  Megaphone,
  MessageSquareHeart,
  Plus,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { useHostel } from '../../context/HostelContext';
import { DashboardLayout, NavItem } from './DashboardLayout';
import { KpiCard, StatusText } from '../common/BrandPrimitives';
import { ComplaintStatus, PaymentRecord, Room } from '../../types/hostel';

interface Props {
  onOpenAssistant: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function WardenDashboard({ onOpenAssistant, onToast }: Props) {
  const {
    state,
    currentUser,
    approveJoiningRequest,
    rejectJoiningRequest,
    markTransferUnderReview,
    approveTransferRequest,
    rejectTransferRequest,
    addRoom,
    updateRoom,
    allocateStudentRoom,
    addPaymentRecord,
    markPaymentPaid,
    updateComplaint,
    respondToReview,
    createAnnouncement,
  } = useHostel();

  const hostelId = currentUser?.hostelId || '';
  const hostel = state.hostels.find((h) => h.id === hostelId);

  const [tab, setTab] = useState('overview');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedRoomByReq, setSelectedRoomByReq] = useState<Record<string, string>>({});
  const [remarksByReq, setRemarksByReq] = useState<Record<string, string>>({});
  const [replyByReview, setReplyByReview] = useState<Record<string, string>>({});
  const [complaintRemarkById, setComplaintRemarkById] = useState<Record<string, string>>({});

  const [roomForm, setRoomForm] = useState({
    roomNumber: '',
    floor: 1,
    capacity: 2,
    roomType: 'Twin Sharing' as Room['roomType'],
    monthlyRent: hostel?.monthlyFee || 6500,
  });

  const [paymentForm, setPaymentForm] = useState({
    studentRecordId: '',
    billingMonth: 'January 2027',
    feeType: 'Hostel Fee' as PaymentRecord['feeType'],
    amount: hostel?.monthlyFee || 6500,
    dueDate: '2027-01-10',
  });

  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    body: '',
    priority: 'Standard' as 'Standard' | 'Important',
  });

  const [feedbackSummary, setFeedbackSummary] = useState('');
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  const hostelStudents = useMemo(
    () => state.students.filter((s) => s.currentHostelId === hostelId),
    [state.students, hostelId]
  );
  const hostelRooms = useMemo(
    () => state.rooms.filter((r) => r.hostelId === hostelId),
    [state.rooms, hostelId]
  );
  const availableRooms = useMemo(
    () => hostelRooms.filter((r) => r.occupied < r.capacity && r.status !== 'Maintenance'),
    [hostelRooms]
  );
  const joiningQueue = useMemo(
    () => state.joiningRequests.filter((j) => j.preferredHostelId === hostelId),
    [state.joiningRequests, hostelId]
  );
  const incomingTransfers = useMemo(
    () => state.transferRequests.filter((t) => t.destinationHostelId === hostelId || t.sourceHostelId === hostelId),
    [state.transferRequests, hostelId]
  );
  const hostelComplaints = useMemo(
    () => state.complaints.filter((c) => c.hostelId === hostelId),
    [state.complaints, hostelId]
  );
  const hostelPayments = useMemo(
    () => state.payments.filter((p) => p.hostelId === hostelId),
    [state.payments, hostelId]
  );
  const hostelReviews = useMemo(
    () => state.reviews.filter((r) => r.hostelId === hostelId),
    [state.reviews, hostelId]
  );
  const hostelAnnouncements = useMemo(
    () => state.announcements.filter((a) => a.hostelId === hostelId || a.hostelId === 'all'),
    [state.announcements, hostelId]
  );

  const filteredStudents = hostelStudents.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    return !q || s.fullName.toLowerCase().includes(q) || s.permanentStudentId.toLowerCase().includes(q);
  });

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'joining', label: 'Student Joining', icon: UserPlus, badge: joiningQueue.filter((j) => j.status === 'Pending' || j.status === 'Under Review').length },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'rooms', label: 'Rooms & Beds', icon: BedDouble },
    { id: 'transfers', label: 'Transfers', icon: ArrowLeftRight, badge: incomingTransfers.filter((t) => t.destinationHostelId === hostelId && (t.status === 'Pending' || t.status === 'Under Review')).length },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'complaints', label: 'Complaints', icon: AlertTriangle, badge: hostelComplaints.filter((c) => c.status !== 'Resolved').length },
    { id: 'feedback', label: 'Feedback', icon: MessageSquareHeart },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
  ];

  const summarizeFeedback = async () => {
    if (hostelReviews.length === 0) return;
    setFeedbackLoading(true);
    setFeedbackError('');
    try {
      const resp = await fetch('/api/ai/analyze-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviews: hostelReviews.map((r) => ({
            hostelName: r.hostelName,
            foodRating: r.foodRating,
            cleanlinessRating: r.cleanlinessRating,
            facilityRating: r.facilityRating,
            comment: r.comment,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setFeedbackError(data.error || 'Summary unavailable.');
      else setFeedbackSummary(data.summary);
    } catch {
      setFeedbackError('Could not reach Gemini proxy endpoint.');
    } finally {
      setFeedbackLoading(false);
    }
  };

  if (!hostel) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 text-center">
        <p className="text-sm text-slate-600">No hostel is currently assigned to this warden account. Contact the Union Leader.</p>
      </div>
    );
  }

  const availableBeds = Math.max(0, hostel.capacity - hostel.occupied);

  return (
    <DashboardLayout
      roleLabel="Hostel Warden"
      contextSubtitle={`${hostel.name} (${hostel.code})`}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      onOpenAssistant={onOpenAssistant}
      onToast={onToast}
    >
      {tab === 'overview' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">{hostel.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {hostel.location} · Scoped strictly to your assigned hostel and incoming transfer requests.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Occupied Beds" value={hostel.occupied} subtext={`Out of ${hostel.capacity} total capacity`} />
            <KpiCard label="Available Beds" value={availableBeds} subtext={`${availableRooms.length} rooms with open beds`} />
            <KpiCard label="Pending Joining" value={joiningQueue.filter((j) => j.status === 'Pending' || j.status === 'Under Review').length} />
            <KpiCard label="Incoming Transfers" value={incomingTransfers.filter((t) => t.destinationHostelId === hostelId && (t.status === 'Pending' || t.status === 'Under Review')).length} />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiCard label="Tracked Hostel Students" value={hostelStudents.length} subtext="Sample profiles in this wing" />
            <KpiCard label="Open Complaints" value={hostelComplaints.filter((c) => c.status !== 'Resolved').length} />
            <KpiCard label="Pending / Overdue Fees" value={hostelPayments.filter((p) => p.status !== 'Paid').length} />
          </div>
        </div>
      )}

      {tab === 'joining' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Student Joining Applications</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Approving a first-time applicant generates a permanent unique Student ID (H360-YYYY-XXXX) and prevents duplicate registrations.
            </p>
          </div>

          {joiningQueue.length === 0 ? (
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
              No joining applications submitted for {hostel.name} yet.
            </div>
          ) : (
            <div className="space-y-4">
              {joiningQueue.map((jr) => {
                const chosenRoom = selectedRoomByReq[jr.id] || availableRooms[0]?.id || '';
                const remark = remarksByReq[jr.id] || '';
                return (
                  <div key={jr.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-slate-500">{jr.id} · Submitted {jr.submittedAt} · Doc: {jr.documentLabel}</p>
                        <h3 className="text-base font-bold text-[#142B4A] dark:text-white">{jr.fullName}</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{jr.department} · {jr.yearOfStudy} · {jr.email} · {jr.phone}</p>
                      </div>
                      <StatusText status={jr.status} />
                    </div>
                    {jr.statement && <p className="text-sm text-slate-600 dark:text-slate-300">{jr.statement}</p>}
                    {jr.generatedStudentId && (
                      <p className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        Issued Permanent Student ID: {jr.generatedStudentId}
                      </p>
                    )}

                    {(jr.status === 'Pending' || jr.status === 'Under Review') && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
                        <select
                          value={chosenRoom}
                          onChange={(e) => setSelectedRoomByReq({ ...selectedRoomByReq, [jr.id]: e.target.value })}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                        >
                          {availableRooms.length === 0 ? (
                            <option value="">No available rooms</option>
                          ) : (
                            availableRooms.map((r) => (
                              <option key={r.id} value={r.id}>
                                Room {r.roomNumber} ({r.capacity - r.occupied} free · {r.roomType})
                              </option>
                            ))
                          )}
                        </select>
                        <input
                          type="text"
                          placeholder="Verification remarks..."
                          value={remark}
                          onChange={(e) => setRemarksByReq({ ...remarksByReq, [jr.id]: e.target.value })}
                          className="flex-1 min-w-[180px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                        />
                        <button
                          onClick={() => {
                            const res = approveJoiningRequest(jr.id, chosenRoom, remark);
                            onToast(res.ok ? 'success' : 'error', res.message);
                          }}
                          className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold"
                        >
                          Approve & Issue ID
                        </button>
                        <button
                          onClick={() => {
                            const res = rejectJoiningRequest(jr.id, remark);
                            onToast(res.ok ? 'info' : 'error', res.message);
                          }}
                          className="px-4 py-2 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 text-xs font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'students' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Residents in {hostel.name}</h1>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search ID or name..."
                className="pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111B2E]"
              />
            </div>
          </div>
          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Student ID</th>
                    <th className="text-left px-5 py-3 font-medium">Name</th>
                    <th className="text-left px-5 py-3 font-medium">Current Room</th>
                    <th className="text-left px-5 py-3 font-medium">Emergency Contact</th>
                    <th className="text-right px-5 py-3 font-medium">Reallocate Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3 font-mono font-semibold text-xs text-[#0D9488]">{s.permanentStudentId}</td>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#142B4A] dark:text-white">{s.fullName}</p>
                        <p className="text-xs text-slate-500">{s.department}</p>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs">{s.currentRoomNumber}</td>
                      <td className="px-5 py-3 text-xs">{s.emergencyContactName} ({s.emergencyContactPhone})</td>
                      <td className="px-5 py-3 text-right">
                        <select
                          value={s.currentRoomId}
                          onChange={(e) => {
                            const res = allocateStudentRoom(s.id, e.target.value);
                            onToast(res.ok ? 'success' : 'error', res.message);
                          }}
                          className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
                        >
                          {hostelRooms.map((r) => (
                            <option key={r.id} value={r.id} disabled={r.id !== s.currentRoomId && r.occupied >= r.capacity}>
                              {r.roomNumber} ({r.occupied}/{r.capacity})
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">No students match your search.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'rooms' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Room & Bed Capacity Management</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = addRoom({ hostelId, ...roomForm });
              onToast(res.ok ? 'success' : 'error', res.message);
              if (res.ok) setRoomForm({ ...roomForm, roomNumber: '' });
            }}
            className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium mb-1">Room No.</label>
              <input required placeholder="e.g. A-305" value={roomForm.roomNumber} onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Floor</label>
              <input type="number" min={0} value={roomForm.floor} onChange={(e) => setRoomForm({ ...roomForm, floor: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Capacity</label>
              <input type="number" min={1} max={6} value={roomForm.capacity} onChange={(e) => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Type</label>
              <select value={roomForm.roomType} onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value as Room['roomType'] })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option>Single</option>
                <option>Twin Sharing</option>
                <option>Triple Sharing</option>
                <option>Quad</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Rent (₹/mo)</label>
              <input type="number" min={1000} value={roomForm.monthlyRent} onChange={(e) => setRoomForm({ ...roomForm, monthlyRent: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 h-[38px]">
              <Plus className="w-4 h-4" />
              Add Room
            </button>
          </form>

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Room</th>
                    <th className="text-left px-5 py-3 font-medium">Type</th>
                    <th className="text-right px-5 py-3 font-medium">Occupancy</th>
                    <th className="text-right px-5 py-3 font-medium">Rent</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">Adjust Capacity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {hostelRooms.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3 font-mono font-semibold text-[#142B4A] dark:text-white">{r.roomNumber} (Floor {r.floor})</td>
                      <td className="px-5 py-3 text-xs">{r.roomType}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-xs">{r.occupied}/{r.capacity}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-xs">₹{r.monthlyRent.toLocaleString('en-IN')}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={r.status} /></td>
                      <td className="px-5 py-3 text-right space-x-2">
                        <button
                          onClick={() => {
                            const res = updateRoom(r.id, { capacity: r.capacity + 1 });
                            onToast(res.ok ? 'success' : 'error', res.message);
                          }}
                          className="text-xs font-medium text-[#0D9488] hover:underline"
                        >
                          +1 Bed
                        </button>
                        <button
                          onClick={() => {
                            const res = updateRoom(r.id, { capacity: r.capacity - 1 });
                            onToast(res.ok ? 'success' : 'error', res.message);
                          }}
                          className="text-xs font-medium text-slate-500 hover:text-rose-600"
                        >
                          -1 Bed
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

      {tab === 'transfers' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Inter-Hostel Transfer Approvals</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Approving an incoming transfer keeps the student’s permanent ID unchanged, preserves full prior hostel history, and updates both hostels’ bed counts atomically.
            </p>
          </div>
          {incomingTransfers.length === 0 ? (
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
              No incoming or outgoing transfer requests for {hostel.name}.
            </div>
          ) : (
            <div className="space-y-4">
              {incomingTransfers.map((tr) => {
                const isDestination = tr.destinationHostelId === hostelId;
                const chosenRoom = selectedRoomByReq[tr.id] || availableRooms[0]?.id || '';
                const remark = remarksByReq[tr.id] || '';
                const canDecide = isDestination && (tr.status === 'Pending' || tr.status === 'Under Review');
                return (
                  <div key={tr.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-[#0D9488] font-semibold">
                          {tr.permanentStudentId} · {isDestination ? 'Incoming Transfer' : 'Outgoing Transfer'} · {tr.submittedAt}
                        </p>
                        <h3 className="text-base font-bold text-[#142B4A] dark:text-white">
                          {tr.studentName}: {tr.sourceHostelName} ({tr.sourceRoomNumber}) → {tr.destinationHostelName}
                        </h3>
                      </div>
                      <StatusText status={tr.status} />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300"><span className="font-semibold">Reason:</span> {tr.reason}</p>
                    {tr.remarks && <p className="text-xs text-slate-500">Remarks: {tr.remarks}</p>}

                    {canDecide && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
                        <select
                          value={chosenRoom}
                          onChange={(e) => setSelectedRoomByReq({ ...selectedRoomByReq, [tr.id]: e.target.value })}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                        >
                          {availableRooms.length === 0 ? (
                            <option value="">No beds available</option>
                          ) : (
                            availableRooms.map((r) => (
                              <option key={r.id} value={r.id}>
                                Allocate {r.roomNumber} ({r.capacity - r.occupied} free)
                              </option>
                            ))
                          )}
                        </select>
                        <input
                          type="text"
                          placeholder="Approval / rejection remarks..."
                          value={remark}
                          onChange={(e) => setRemarksByReq({ ...remarksByReq, [tr.id]: e.target.value })}
                          className="flex-1 min-w-[180px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                        />
                        {tr.status === 'Pending' && (
                          <button
                            onClick={() => {
                              const res = markTransferUnderReview(tr.id);
                              onToast('info', res.message);
                            }}
                            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                          >
                            Mark Under Review
                          </button>
                        )}
                        <button
                          onClick={() => {
                            const res = approveTransferRequest(tr.id, chosenRoom, remark);
                            onToast(res.ok ? 'success' : 'error', res.message);
                          }}
                          className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold"
                        >
                          Approve Transfer
                        </button>
                        <button
                          onClick={() => {
                            const res = rejectTransferRequest(tr.id, remark);
                            onToast(res.ok ? 'info' : 'error', res.message);
                          }}
                          className="px-4 py-2 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 text-xs font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Payment Management</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = addPaymentRecord(paymentForm);
              onToast(res.ok ? 'success' : 'error', res.message);
            }}
            className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid sm:grid-cols-6 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Student</label>
              <select required value={paymentForm.studentRecordId} onChange={(e) => setPaymentForm({ ...paymentForm, studentRecordId: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="">Select student...</option>
                {hostelStudents.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.permanentStudentId})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Fee Type</label>
              <select value={paymentForm.feeType} onChange={(e) => setPaymentForm({ ...paymentForm, feeType: e.target.value as PaymentRecord['feeType'] })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option>Hostel Fee</option>
                <option>Mess Fee</option>
                <option>Maintenance</option>
                <option>Security Deposit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Month</label>
              <input required value={paymentForm.billingMonth} onChange={(e) => setPaymentForm({ ...paymentForm, billingMonth: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Amount (₹)</label>
              <input type="number" min={100} required value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold h-[38px]">
              Issue Invoice
            </button>
          </form>

          <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Receipt</th>
                    <th className="text-left px-5 py-3 font-medium">Student</th>
                    <th className="text-left px-5 py-3 font-medium">Month / Type</th>
                    <th className="text-right px-5 py-3 font-medium">Amount</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">Confirm Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {hostelPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 font-mono text-xs">{p.receiptNumber}</td>
                      <td className="px-5 py-3 text-xs">{p.studentName}</td>
                      <td className="px-5 py-3 text-xs">{p.billingMonth} · {p.feeType}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-xs">₹{p.amount.toLocaleString('en-IN')}</td>
                      <td className="px-5 py-3 text-xs"><StatusText status={p.status} /></td>
                      <td className="px-5 py-3 text-right">
                        {p.status !== 'Paid' ? (
                          <button
                            onClick={() => {
                              const res = markPaymentPaid(p.id, 'UPI');
                              onToast(res.ok ? 'success' : 'error', res.message);
                            }}
                            className="text-xs font-semibold text-[#0D9488] hover:underline"
                          >
                            Mark Paid (UPI)
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 font-mono">{p.paidDate}</span>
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

      {tab === 'complaints' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Complaints Desk — {hostel.name}</h1>
          {hostelComplaints.map((c) => (
            <div key={c.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-slate-500">{c.id} · {c.category} · {c.priority} · Room {c.roomNumber}</p>
                  <h3 className="text-base font-bold text-[#142B4A] dark:text-white">{c.title}</h3>
                </div>
                <StatusText status={c.status} />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{c.description}</p>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <input
                  type="text"
                  placeholder="Resolution remarks..."
                  value={complaintRemarkById[c.id] ?? c.wardenRemarks ?? ''}
                  onChange={(e) => setComplaintRemarkById({ ...complaintRemarkById, [c.id]: e.target.value })}
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                />
                {(['In Progress', 'Resolved'] as ComplaintStatus[]).map((nextStatus) => (
                  <button
                    key={nextStatus}
                    onClick={() => {
                      const res = updateComplaint(c.id, nextStatus, complaintRemarkById[c.id] ?? c.wardenRemarks ?? '');
                      onToast(res.ok ? 'success' : 'error', res.message);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      nextStatus === 'Resolved'
                        ? 'bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C]'
                        : 'border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    Mark {nextStatus}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {hostelComplaints.length === 0 && (
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
              No complaints filed for {hostel.name}.
            </div>
          )}
        </div>
      )}

      {tab === 'feedback' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Resident Feedback & Reviews</h1>
            <button
              onClick={summarizeFeedback}
              disabled={feedbackLoading || hostelReviews.length === 0}
              className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {feedbackLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Analyze Feedback with AI
            </button>
          </div>
          {feedbackError && <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3 rounded-lg border border-amber-200 dark:border-amber-800">{feedbackError}</p>}
          {feedbackSummary && (
            <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-sm leading-relaxed whitespace-pre-wrap">
              {feedbackSummary}
            </div>
          )}
          <div className="space-y-4">
            {hostelReviews.map((r) => (
              <div key={r.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-[#142B4A] dark:text-white">{r.studentName}</span>
                  <span className="font-mono">Food {r.foodRating}/5 · Cleanliness {r.cleanlinessRating}/5 · Facilities {r.facilityRating}/5</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{r.comment}</p>
                {r.wardenResponse ? (
                  <p className="text-xs text-[#0D9488] pt-2 border-t border-slate-100 dark:border-slate-800">
                    Response ({r.respondedAt}): {r.wardenResponse}
                  </p>
                ) : (
                  <div className="flex gap-2 pt-2">
                    <input
                      placeholder="Write a polite warden response..."
                      value={replyByReview[r.id] || ''}
                      onChange={(e) => setReplyByReview({ ...replyByReview, [r.id]: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                    />
                    <button
                      onClick={() => {
                        const res = respondToReview(r.id, replyByReview[r.id] || '');
                        onToast(res.ok ? 'success' : 'error', res.message);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#142B4A] text-white text-xs font-semibold"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'announcements' && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-[#142B4A] dark:text-white">Hostel Announcements</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = createAnnouncement({ ...announcementForm, hostelId });
              onToast(res.ok ? 'success' : 'error', res.message);
              if (res.ok) setAnnouncementForm({ title: '', body: '', priority: 'Standard' });
            }}
            className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="Notice Title" value={announcementForm.title} onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              <select value={announcementForm.priority} onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value as 'Standard' | 'Important' })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                <option value="Standard">Standard</option>
                <option value="Important">Important</option>
              </select>
            </div>
            <textarea required rows={3} placeholder="Notify hostel residents..." value={announcementForm.body} onChange={(e) => setAnnouncementForm({ ...announcementForm, body: e.target.value })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#142B4A] text-white dark:bg-[#14B8A6] dark:text-[#0B192C] text-xs font-semibold">
              Publish to {hostel.name}
            </button>
          </form>

          <div className="space-y-3">
            {hostelAnnouncements.map((a) => (
              <div key={a.id} className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs text-slate-500">{a.hostelName} · {a.createdAt} · {a.authorName} ({a.priority})</p>
                <h3 className="mt-1 text-base font-bold text-[#142B4A] dark:text-white">{a.title}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
