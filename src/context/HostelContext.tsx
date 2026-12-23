import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Announcement,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  Hostel,
  Hostel360State,
  PaymentRecord,
  PriorityLevel,
  Room,
  SystemSettings,
  UserAccount,
  Warden,
} from '../types/hostel';
import { demoHash, INITIAL_STATE } from '../data/seedData';

const STORAGE_KEY = 'hostel360_preview_state_v1';
const THEME_KEY = 'hostel360_theme';

interface ActionResult {
  ok: boolean;
  message: string;
  generatedId?: string;
}

interface HostelContextValue {
  state: Hostel360State;
  currentUser: UserAccount | null;
  darkMode: boolean;
  toggleDarkMode: () => void;
  login: (email: string, password: string) => ActionResult & { user?: UserAccount };
  logout: () => void;
  resetDemoState: () => void;
  requestPasswordReset: (email: string) => ActionResult;
  changePassword: (currentPassword: string, newPassword: string) => ActionResult;
  submitContactMessage: (data: { name: string; email: string; subject: string; message: string }) => ActionResult;
  submitJoiningRequest: (data: {
    fullName: string;
    email: string;
    phone: string;
    department: string;
    yearOfStudy: string;
    preferredHostelId: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    documentLabel: string;
    statement: string;
    password: string;
  }) => ActionResult;
  approveJoiningRequest: (requestId: string, roomId: string, remarks: string) => ActionResult;
  rejectJoiningRequest: (requestId: string, remarks: string) => ActionResult;
  submitTransferRequest: (destinationHostelId: string, reason: string) => ActionResult;
  markTransferUnderReview: (transferId: string) => ActionResult;
  approveTransferRequest: (transferId: string, roomId: string, remarks: string) => ActionResult;
  rejectTransferRequest: (transferId: string, remarks: string) => ActionResult;
  submitComplaint: (data: {
    title: string;
    category: ComplaintCategory;
    priority: PriorityLevel;
    description: string;
    attachmentName?: string;
    aiClassified?: boolean;
  }) => ActionResult;
  updateComplaint: (complaintId: string, status: ComplaintStatus, wardenRemarks: string) => ActionResult;
  escalateComplaint: (complaintId: string) => ActionResult;
  addPaymentRecord: (data: {
    studentRecordId: string;
    billingMonth: string;
    feeType: PaymentRecord['feeType'];
    amount: number;
    dueDate: string;
  }) => ActionResult;
  markPaymentPaid: (paymentId: string, method: NonNullable<PaymentRecord['method']>) => ActionResult;
  submitReview: (data: {
    foodRating: number;
    cleanlinessRating: number;
    facilityRating: number;
    comment: string;
  }) => ActionResult;
  respondToReview: (reviewId: string, response: string) => ActionResult;
  addRoom: (data: {
    hostelId: string;
    roomNumber: string;
    floor: number;
    capacity: number;
    roomType: Room['roomType'];
    monthlyRent: number;
  }) => ActionResult;
  updateRoom: (roomId: string, updates: Partial<Pick<Room, 'capacity' | 'monthlyRent' | 'roomType' | 'status'>>) => ActionResult;
  addHostel: (data: Omit<Hostel, 'id' | 'occupied' | 'wardenId' | 'wardenEmail' | 'wardenPhone' | 'wardenName'> & { wardenName?: string; wardenEmail?: string; wardenPhone?: string }) => ActionResult;
  updateHostel: (hostelId: string, updates: Partial<Hostel>) => ActionResult;
  deactivateHostel: (hostelId: string) => ActionResult;
  addWarden: (data: { fullName: string; email: string; phone: string; hostelId: string; officeHours: string }) => ActionResult;
  updateWarden: (wardenId: string, updates: Partial<Pick<Warden, 'fullName' | 'phone' | 'officeHours' | 'active' | 'hostelId'>>) => ActionResult;
  createAnnouncement: (data: { title: string; body: string; priority: Announcement['priority']; hostelId: string | 'all' }) => ActionResult;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (updates: Partial<SystemSettings>) => ActionResult;
  updateStudentProfile: (studentRecordId: string, updates: { phone?: string; emergencyContactName?: string; emergencyContactPhone?: string; homeCity?: string }) => ActionResult;
  allocateStudentRoom: (studentRecordId: string, newRoomId: string) => ActionResult;
  unreadNotificationCount: number;
  visibleNotifications: Hostel360State['notifications'];
}

const HostelContext = createContext<HostelContextValue | null>(null);

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTimestamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

function loadInitialState(): Hostel360State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Hostel360State;
    if (Array.isArray(parsed.hostels) && parsed.hostels.length > 0 && Array.isArray(parsed.users)) {
      return parsed;
    }
    return INITIAL_STATE;
  } catch {
    return INITIAL_STATE;
  }
}

export function HostelProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Hostel360State>(loadInitialState);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage failure
    }
  }, [darkMode]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) || null,
    [state.users, currentUserId]
  );

  const visibleNotifications = useMemo(() => {
    if (!currentUser) return [];
    return state.notifications.filter((n) => {
      if (n.targetRole === 'all') return true;
      if (n.targetUserId && n.targetUserId === currentUser.id) return true;
      if (n.targetRole === currentUser.role) {
        if (n.targetRole === 'warden' && n.targetHostelId) {
          return n.targetHostelId === currentUser.hostelId;
        }
        return !n.targetUserId;
      }
      return false;
    });
  }, [state.notifications, currentUser]);

  const unreadNotificationCount = useMemo(() => {
    if (!currentUser) return 0;
    return visibleNotifications.filter((n) => !n.readBy.includes(currentUser.id)).length;
  }, [visibleNotifications, currentUser]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const appendLog = (prev: Hostel360State, action: string, entity: string, details: string) => ({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actorName: currentUser?.name || 'Public Visitor',
    actorRole: currentUser?.role || ('System' as const),
    action,
    entity,
    details,
    timestamp: nowTimestamp(),
  });

  const login = (email: string, password: string): ActionResult & { user?: UserAccount } => {
    const cleanEmail = email.trim().toLowerCase();
    const user = state.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return { ok: false, message: 'No account found with that email address.' };
    }
    if (!user.active) {
      return { ok: false, message: 'This account is deactivated. Contact the Union Leader.' };
    }
    if (user.passwordHash !== demoHash(password)) {
      return { ok: false, message: 'Incorrect password. Please try again.' };
    }
    setCurrentUserId(user.id);
    setState((prev) => ({
      ...prev,
      activityLogs: [
        {
          id: `log-${Date.now()}`,
          actorName: user.name,
          actorRole: user.role,
          action: 'Signed In',
          entity: user.id,
          details: `Role-based session started for ${user.email}.`,
          timestamp: nowTimestamp(),
        },
        ...prev.activityLogs.slice(0, 49),
      ],
    }));
    return { ok: true, message: `Signed in as ${user.name}.`, user };
  };

  const logout = () => {
    setCurrentUserId(null);
  };

  const resetDemoState = () => {
    setState(INITIAL_STATE);
    setCurrentUserId(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const requestPasswordReset = (email: string): ActionResult => {
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    const found = state.users.find((u) => u.email.toLowerCase() === clean);
    if (!found) {
      return { ok: true, message: 'If an account matches that email, a reset link will be sent via the configured SMTP mailer (demo mode does not send emails).' };
    }
    return {
      ok: true,
      message: `Password reset workflow recorded for ${found.email}. Live email delivery requires SMTP configuration in /php-backend/config/config.php.`,
    };
  };

  const changePassword = (currentPassword: string, newPassword: string): ActionResult => {
    if (!currentUser) return { ok: false, message: 'Please sign in first.' };
    if (currentUser.passwordHash !== demoHash(currentPassword)) {
      return { ok: false, message: 'Current password is incorrect.' };
    }
    if (newPassword.length < 8) {
      return { ok: false, message: 'New password must be at least 8 characters long.' };
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, passwordHash: demoHash(newPassword), mustChangePassword: false } : u
      ),
      activityLogs: [appendLog(prev, 'Changed Password', currentUser.id, 'User updated account password.'), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: 'Password updated for your current session.' };
  };

  const submitContactMessage = (data: { name: string; email: string; subject: string; message: string }): ActionResult => {
    if (!data.name.trim() || !data.email.includes('@') || !data.message.trim()) {
      return { ok: false, message: 'Please complete your name, a valid email, and message.' };
    }
    setState((prev) => ({
      ...prev,
      contactMessages: [
        {
          id: `msg-${Date.now()}`,
          name: data.name.trim(),
          email: data.email.trim(),
          subject: data.subject.trim() || 'General Inquiry',
          message: data.message.trim(),
          createdAt: nowTimestamp(),
        },
        ...prev.contactMessages,
      ],
    }));
    return { ok: true, message: 'Thank you. Your inquiry has been logged for the HOSTEL 360 network desk.' };
  };

  const submitJoiningRequest: HostelContextValue['submitJoiningRequest'] = (data) => {
    const email = data.email.trim().toLowerCase();
    if (!data.fullName.trim() || !email.includes('@') || !data.phone.trim()) {
      return { ok: false, message: 'Full name, valid email, and phone number are required.' };
    }
    if (data.password.length < 8) {
      return { ok: false, message: 'Password must be at least 8 characters.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, message: 'An account with this email already exists. Duplicate registration is blocked.' };
    }
    if (state.joiningRequests.some((j) => j.email.toLowerCase() === email && (j.status === 'Pending' || j.status === 'Under Review'))) {
      return { ok: false, message: 'A pending joining application already exists for this email.' };
    }
    const reqId = `jr-${Date.now().toString().slice(-5)}`;
    const targetHostel = state.hostels.find((h) => h.id === data.preferredHostelId);
    setState((prev) => ({
      ...prev,
      joiningRequests: [
        {
          id: reqId,
          fullName: data.fullName.trim(),
          email,
          phone: data.phone.trim(),
          department: data.department.trim() || 'General Studies',
          yearOfStudy: data.yearOfStudy.trim() || '1st Year',
          preferredHostelId: data.preferredHostelId,
          emergencyContactName: data.emergencyContactName.trim() || 'Parent / Guardian',
          emergencyContactPhone: data.emergencyContactPhone.trim() || data.phone.trim(),
          documentLabel: data.documentLabel.trim() || 'Admission_Letter.pdf',
          statement: data.statement.trim(),
          status: 'Pending',
          submittedAt: todayISO(),
          passwordSeed: demoHash(data.password),
        },
        ...prev.joiningRequests,
      ],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          targetRole: 'warden',
          targetHostelId: data.preferredHostelId,
          category: 'Joining',
          title: 'New Student Joining Application',
          message: `${data.fullName.trim()} applied to join ${targetHostel?.name || 'your hostel'}.`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        ...prev.notifications,
      ],
    }));
    return {
      ok: true,
      message: `Application ${reqId} submitted to ${targetHostel?.name || 'the selected hostel'}. Once the warden approves, your permanent Student ID will be issued.`,
      generatedId: reqId,
    };
  };

  const approveJoiningRequest = (requestId: string, roomId: string, remarks: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized action.' };
    }
    const req = state.joiningRequests.find((r) => r.id === requestId);
    if (!req) return { ok: false, message: 'Joining request not found.' };
    if (req.status === 'Approved') return { ok: false, message: 'Application was already approved.' };
    if (currentUser.role === 'warden' && req.preferredHostelId !== currentUser.hostelId) {
      return { ok: false, message: 'Wardens can only approve joining requests for their assigned hostel.' };
    }
    if (state.students.some((s) => s.email.toLowerCase() === req.email.toLowerCase())) {
      return { ok: false, message: 'Duplicate student profile prevented. This email already holds a permanent Student ID.' };
    }

    const room = state.rooms.find((r) => r.id === roomId && r.hostelId === req.preferredHostelId);
    if (!room) return { ok: false, message: 'Please choose a valid room in this hostel.' };
    if (room.occupied >= room.capacity) {
      return { ok: false, message: `Room ${room.roomNumber} is already at full capacity (${room.occupied}/${room.capacity}).` };
    }

    const hostel = state.hostels.find((h) => h.id === req.preferredHostelId);
    if (!hostel || hostel.occupied >= hostel.capacity) {
      return { ok: false, message: 'Hostel capacity is currently full.' };
    }

    const year = new Date().getFullYear();
    const seqStr = String(state.nextStudentSeq).padStart(4, '0');
    const permanentId = `${state.settings.idPrefix}-${year}-${seqStr}`;
    const newUserId = `u-s-${Date.now()}`;
    const newStudentRecordId = `st-${Date.now()}`;
    const vrfToken = `VRF-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${year}-${seqStr}`;

    setState((prev) => ({
      ...prev,
      nextStudentSeq: prev.nextStudentSeq + 1,
      joiningRequests: prev.joiningRequests.map((j) =>
        j.id === requestId
          ? { ...j, status: 'Approved', reviewedBy: currentUser.name, remarks: remarks.trim() || 'Verified and admitted.', generatedStudentId: permanentId }
          : j
      ),
      users: [
        ...prev.users,
        {
          id: newUserId,
          email: req.email,
          passwordHash: req.passwordSeed || demoHash('Student@360'),
          role: 'student',
          name: req.fullName,
          active: true,
          studentRecordId: newStudentRecordId,
          createdAt: todayISO(),
        },
      ],
      students: [
        ...prev.students,
        {
          id: newStudentRecordId,
          permanentStudentId: permanentId,
          userId: newUserId,
          fullName: req.fullName,
          email: req.email,
          phone: req.phone,
          emergencyContactName: req.emergencyContactName,
          emergencyContactPhone: req.emergencyContactPhone,
          department: req.department,
          yearOfStudy: req.yearOfStudy,
          dateOfBirth: '2005-01-01',
          homeCity: 'Pending Update',
          guardianName: req.emergencyContactName,
          photoUrl: '',
          currentHostelId: hostel.id,
          currentRoomId: room.id,
          currentRoomNumber: room.roomNumber,
          joiningDate: todayISO(),
          status: 'Active',
          verificationToken: vrfToken,
        },
      ],
      rooms: prev.rooms.map((r) => {
        if (r.id !== room.id) return r;
        const nextOcc = r.occupied + 1;
        return { ...r, occupied: nextOcc, status: nextOcc >= r.capacity ? 'Full' : 'Available' };
      }),
      hostels: prev.hostels.map((h) => (h.id === hostel.id ? { ...h, occupied: h.occupied + 1 } : h)),
      history: [
        ...prev.history,
        {
          id: `hh-${Date.now()}`,
          studentId: permanentId,
          hostelId: hostel.id,
          hostelName: hostel.name,
          roomNumber: room.roomNumber,
          joiningDate: todayISO(),
          leavingDate: null,
          transferReason: 'Initial admission approval.',
          approvedBy: currentUser.name,
          status: 'Active',
        },
      ],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          targetRole: 'student',
          targetUserId: newUserId,
          category: 'Joining',
          title: `Admission Approved — ID ${permanentId}`,
          message: `Welcome to ${hostel.name}, Room ${room.roomNumber}. Your permanent Student ID is ${permanentId}.`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        ...prev.notifications,
      ],
      activityLogs: [
        appendLog(prev, 'Approved Joining Request', permanentId, `Issued permanent ID ${permanentId} for ${req.fullName} in ${hostel.name} (${room.roomNumber}).`),
        ...prev.activityLogs.slice(0, 49),
      ],
    }));

    return {
      ok: true,
      message: `Approved! Permanent Student ID ${permanentId} issued and allocated to Room ${room.roomNumber}.`,
      generatedId: permanentId,
    };
  };

  const rejectJoiningRequest = (requestId: string, remarks: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized action.' };
    }
    setState((prev) => ({
      ...prev,
      joiningRequests: prev.joiningRequests.map((j) =>
        j.id === requestId ? { ...j, status: 'Rejected', reviewedBy: currentUser.name, remarks: remarks.trim() || 'Application declined.' } : j
      ),
      activityLogs: [appendLog(prev, 'Rejected Joining Request', requestId, remarks || 'Declined after review.'), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: 'Joining request marked as rejected.' };
  };

  const submitTransferRequest = (destinationHostelId: string, reason: string): ActionResult => {
    if (!currentUser || currentUser.role !== 'student' || !currentUser.studentRecordId) {
      return { ok: false, message: 'Only signed-in students can submit hostel transfers.' };
    }
    const student = state.students.find((s) => s.id === currentUser.studentRecordId);
    if (!student) return { ok: false, message: 'Student profile not found.' };
    if (destinationHostelId === student.currentHostelId) {
      return { ok: false, message: 'Please select a different destination hostel than your current residence.' };
    }
    const activeDuplicate = state.transferRequests.find(
      (t) => t.studentRecordId === student.id && (t.status === 'Pending' || t.status === 'Under Review')
    );
    if (activeDuplicate) {
      return { ok: false, message: `You already have an active transfer request (${activeDuplicate.id}) awaiting review.` };
    }
    if (reason.trim().length < 10) {
      return { ok: false, message: 'Please enter a clear transfer reason (at least 10 characters).' };
    }
    const sourceHostel = state.hostels.find((h) => h.id === student.currentHostelId);
    const destHostel = state.hostels.find((h) => h.id === destinationHostelId);
    if (!destHostel) return { ok: false, message: 'Destination hostel not found.' };

    const newId = `tr-${Date.now().toString().slice(-5)}`;
    setState((prev) => ({
      ...prev,
      transferRequests: [
        {
          id: newId,
          studentRecordId: student.id,
          permanentStudentId: student.permanentStudentId,
          studentName: student.fullName,
          sourceHostelId: student.currentHostelId,
          sourceHostelName: sourceHostel?.name || 'Current Hostel',
          sourceRoomNumber: student.currentRoomNumber,
          destinationHostelId: destHostel.id,
          destinationHostelName: destHostel.name,
          reason: reason.trim(),
          status: 'Pending',
          submittedAt: todayISO(),
          updatedAt: todayISO(),
        },
        ...prev.transferRequests,
      ],
      notifications: [
        {
          id: `nt-${Date.now()}-d`,
          targetRole: 'warden',
          targetHostelId: destHostel.id,
          category: 'Transfer',
          title: 'Incoming Transfer Request',
          message: `${student.fullName} (${student.permanentStudentId}) requested transfer from ${sourceHostel?.name} to ${destHostel.name}.`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        {
          id: `nt-${Date.now()}-a`,
          targetRole: 'union_leader',
          category: 'Transfer',
          title: 'New Inter-Hostel Transfer Logged',
          message: `${student.permanentStudentId}: ${sourceHostel?.name} → ${destHostel.name}.`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        ...prev.notifications,
      ],
      activityLogs: [
        appendLog(prev, 'Submitted Transfer Request', newId, `${student.permanentStudentId} requested transfer to ${destHostel.name}.`),
        ...prev.activityLogs.slice(0, 49),
      ],
    }));

    return {
      ok: true,
      message: `Transfer request ${newId} submitted. Your permanent ID (${student.permanentStudentId}) will remain unchanged upon approval.`,
      generatedId: newId,
    };
  };

  const markTransferUnderReview = (transferId: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized.' };
    }
    setState((prev) => ({
      ...prev,
      transferRequests: prev.transferRequests.map((t) =>
        t.id === transferId ? { ...t, status: 'Under Review', updatedAt: todayISO(), reviewedBy: currentUser.name } : t
      ),
    }));
    return { ok: true, message: 'Transfer marked as Under Review.' };
  };

  const approveTransferRequest = (transferId: string, roomId: string, remarks: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized action.' };
    }
    const transfer = state.transferRequests.find((t) => t.id === transferId);
    if (!transfer) return { ok: false, message: 'Transfer request not found.' };
    if (transfer.status === 'Completed' || transfer.status === 'Rejected') {
      return { ok: false, message: 'This transfer request has already been finalized.' };
    }
    if (currentUser.role === 'warden' && currentUser.hostelId !== transfer.destinationHostelId) {
      return { ok: false, message: 'Only the destination hostel warden or Union Leader can approve this transfer.' };
    }

    const destHostel = state.hostels.find((h) => h.id === transfer.destinationHostelId);
    if (!destHostel || destHostel.occupied >= destHostel.capacity) {
      return { ok: false, message: 'Transfer blocked: destination hostel has no available capacity.' };
    }
    const destRoom = state.rooms.find((r) => r.id === roomId && r.hostelId === destHostel.id);
    if (!destRoom) return { ok: false, message: 'Please select an available room in the destination hostel.' };
    if (destRoom.occupied >= destRoom.capacity) {
      return { ok: false, message: `Room ${destRoom.roomNumber} is full (${destRoom.occupied}/${destRoom.capacity}). Choose another room.` };
    }

    const student = state.students.find((s) => s.id === transfer.studentRecordId);
    if (!student) return { ok: false, message: 'Student record missing.' };

    const dateNow = todayISO();

    setState((prev) => ({
      ...prev,
      // 1. Update transfer status to Completed
      transferRequests: prev.transferRequests.map((t) =>
        t.id === transferId
          ? {
              ...t,
              status: 'Completed',
              updatedAt: dateNow,
              reviewedBy: currentUser.name,
              remarks: remarks.trim() || `Approved & completed. Permanent ID ${student.permanentStudentId} preserved.`,
              allocatedRoomNumber: destRoom.roomNumber,
            }
          : t
      ),
      // 2. Preserve Student ID, update current hostel/room allocation
      students: prev.students.map((s) =>
        s.id === student.id
          ? { ...s, currentHostelId: destHostel.id, currentRoomId: destRoom.id, currentRoomNumber: destRoom.roomNumber }
          : s
      ),
      // 3. Close previous active history entry and append new active entry (never delete history!)
      history: [
        ...prev.history.map((hh) =>
          hh.studentId === student.permanentStudentId && hh.status === 'Active'
            ? { ...hh, status: 'Transferred' as const, leavingDate: dateNow, transferReason: transfer.reason }
            : hh
        ),
        {
          id: `hh-${Date.now()}`,
          studentId: student.permanentStudentId,
          hostelId: destHostel.id,
          hostelName: destHostel.name,
          roomNumber: destRoom.roomNumber,
          joiningDate: dateNow,
          leavingDate: null,
          transferReason: `Approved transfer from ${transfer.sourceHostelName}.`,
          approvedBy: currentUser.name,
          status: 'Active',
        },
      ],
      // 4. Adjust source and destination room capacities atomically
      rooms: prev.rooms.map((r) => {
        if (r.id === student.currentRoomId) {
          const nextOcc = Math.max(0, r.occupied - 1);
          return { ...r, occupied: nextOcc, status: nextOcc >= r.capacity ? 'Full' : 'Available' };
        }
        if (r.id === destRoom.id) {
          const nextOcc = r.occupied + 1;
          return { ...r, occupied: nextOcc, status: nextOcc >= r.capacity ? 'Full' : 'Available' };
        }
        return r;
      }),
      // 5. Adjust hostel occupancy counts
      hostels: prev.hostels.map((h) => {
        if (h.id === transfer.sourceHostelId) return { ...h, occupied: Math.max(0, h.occupied - 1) };
        if (h.id === destHostel.id) return { ...h, occupied: h.occupied + 1 };
        return h;
      }),
      // 6. Notify student & source warden
      notifications: [
        {
          id: `nt-${Date.now()}-stu`,
          targetRole: 'student',
          targetUserId: student.userId,
          category: 'Transfer',
          title: 'Hostel Transfer Approved & Completed',
          message: `You are now allocated to ${destHostel.name}, Room ${destRoom.roomNumber}. Your permanent ID ${student.permanentStudentId} remains unchanged.`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        {
          id: `nt-${Date.now()}-src`,
          targetRole: 'warden',
          targetHostelId: transfer.sourceHostelId,
          category: 'Transfer',
          title: 'Resident Transferred Out',
          message: `${student.fullName} (${student.permanentStudentId}) transferred from Room ${student.currentRoomNumber} to ${destHostel.name}.`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        ...prev.notifications,
      ],
      activityLogs: [
        appendLog(
          prev,
          'Completed Transfer',
          student.permanentStudentId,
          `Transferred ${student.fullName} (${student.permanentStudentId}) from ${transfer.sourceHostelName} to ${destHostel.name} (${destRoom.roomNumber}). History preserved.`
        ),
        ...prev.activityLogs.slice(0, 49),
      ],
    }));

    return {
      ok: true,
      message: `Transfer completed! ${student.fullName} moved to ${destHostel.name}, Room ${destRoom.roomNumber}. Permanent ID ${student.permanentStudentId} preserved.`,
    };
  };

  const rejectTransferRequest = (transferId: string, remarks: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized action.' };
    }
    const transfer = state.transferRequests.find((t) => t.id === transferId);
    if (!transfer) return { ok: false, message: 'Transfer not found.' };
    const student = state.students.find((s) => s.id === transfer.studentRecordId);
    setState((prev) => ({
      ...prev,
      transferRequests: prev.transferRequests.map((t) =>
        t.id === transferId
          ? { ...t, status: 'Rejected', updatedAt: todayISO(), reviewedBy: currentUser.name, remarks: remarks.trim() || 'Transfer declined.' }
          : t
      ),
      notifications: student
        ? [
            {
              id: `nt-${Date.now()}`,
              targetRole: 'student',
              targetUserId: student.userId,
              category: 'Transfer',
              title: 'Transfer Request Update',
              message: `Your transfer request to ${transfer.destinationHostelName} was rejected. Remarks: ${remarks || 'See transfer panel.'}`,
              createdAt: nowTimestamp(),
              readBy: [],
            },
            ...prev.notifications,
          ]
        : prev.notifications,
      activityLogs: [appendLog(prev, 'Rejected Transfer', transferId, remarks || 'Transfer declined.'), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: 'Transfer request rejected and student notified.' };
  };

  const submitComplaint: HostelContextValue['submitComplaint'] = (data) => {
    if (!currentUser || currentUser.role !== 'student' || !currentUser.studentRecordId) {
      return { ok: false, message: 'Only students can submit complaints.' };
    }
    const student = state.students.find((s) => s.id === currentUser.studentRecordId);
    if (!student) return { ok: false, message: 'Student profile missing.' };
    if (!data.title.trim() || !data.description.trim()) {
      return { ok: false, message: 'Please provide both a complaint title and description.' };
    }
    const hostel = state.hostels.find((h) => h.id === student.currentHostelId);
    const id = `cp-${Date.now().toString().slice(-5)}`;
    const newComplaint: Complaint = {
      id,
      studentRecordId: student.id,
      permanentStudentId: student.permanentStudentId,
      studentName: student.fullName,
      hostelId: student.currentHostelId,
      hostelName: hostel?.name || 'Hostel',
      roomNumber: student.currentRoomNumber,
      title: data.title.trim(),
      category: data.category,
      priority: data.priority,
      description: data.description.trim(),
      attachmentName: data.attachmentName,
      status: 'Pending',
      createdAt: todayISO(),
      updatedAt: todayISO(),
      aiClassified: Boolean(data.aiClassified),
    };
    setState((prev) => ({
      ...prev,
      complaints: [newComplaint, ...prev.complaints],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          targetRole: 'warden',
          targetHostelId: student.currentHostelId,
          category: 'Complaint',
          title: `New ${data.category} Complaint`,
          message: `${student.currentRoomNumber}: ${data.title.trim()}`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        ...prev.notifications,
      ],
      activityLogs: [appendLog(prev, 'Submitted Complaint', id, `${data.category} complaint logged at ${hostel?.name}.`), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: `Complaint ${id} submitted to ${hostel?.name}.`, generatedId: id };
  };

  const updateComplaint = (complaintId: string, status: ComplaintStatus, wardenRemarks: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized.' };
    }
    const comp = state.complaints.find((c) => c.id === complaintId);
    if (!comp) return { ok: false, message: 'Complaint not found.' };
    const student = state.students.find((s) => s.id === comp.studentRecordId);
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) =>
        c.id === complaintId
          ? { ...c, status, wardenRemarks: wardenRemarks.trim() || c.wardenRemarks, updatedAt: todayISO(), escalated: status === 'Escalated' ? true : c.escalated }
          : c
      ),
      notifications: student
        ? [
            {
              id: `nt-${Date.now()}`,
              targetRole: 'student',
              targetUserId: student.userId,
              category: 'Complaint',
              title: `Complaint ${status}`,
              message: `Ticket ${comp.id} (${comp.title}) updated to ${status}.`,
              createdAt: nowTimestamp(),
              readBy: [],
            },
            ...prev.notifications,
          ]
        : prev.notifications,
      activityLogs: [appendLog(prev, 'Updated Complaint', complaintId, `Status changed to ${status}.`), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: `Complaint updated to ${status}.` };
  };

  const escalateComplaint = (complaintId: string): ActionResult => {
    return updateComplaint(complaintId, 'Escalated', 'Escalated by Union Leader for priority estate resolution.');
  };

  const addPaymentRecord: HostelContextValue['addPaymentRecord'] = (data) => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized.' };
    }
    const student = state.students.find((s) => s.id === data.studentRecordId);
    if (!student) return { ok: false, message: 'Select a valid student.' };
    if (data.amount <= 0) return { ok: false, message: 'Amount must be greater than zero.' };
    const hostel = state.hostels.find((h) => h.id === student.currentHostelId);
    const id = `pay-${Date.now().toString().slice(-5)}`;
    const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    setState((prev) => ({
      ...prev,
      payments: [
        {
          id,
          receiptNumber,
          studentRecordId: student.id,
          permanentStudentId: student.permanentStudentId,
          studentName: student.fullName,
          hostelId: student.currentHostelId,
          hostelName: hostel?.name || 'Hostel',
          billingMonth: data.billingMonth,
          feeType: data.feeType,
          amount: Number(data.amount),
          dueDate: data.dueDate,
          paidDate: null,
          status: 'Pending',
        },
        ...prev.payments,
      ],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          targetRole: 'student',
          targetUserId: student.userId,
          category: 'Payment',
          title: `New Fee Notice — ₹${Number(data.amount).toLocaleString('en-IN')}`,
          message: `${data.feeType} for ${data.billingMonth} is due on ${data.dueDate}.`,
          createdAt: nowTimestamp(),
          readBy: [],
        },
        ...prev.notifications,
      ],
      activityLogs: [appendLog(prev, 'Created Payment Record', receiptNumber, `₹${data.amount} ${data.feeType} for ${student.permanentStudentId}.`), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: `Payment record ${receiptNumber} created.` };
  };

  const markPaymentPaid = (paymentId: string, method: NonNullable<PaymentRecord['method']>): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Only authorized staff can confirm payment receipts.' };
    }
    const pay = state.payments.find((p) => p.id === paymentId);
    if (!pay) return { ok: false, message: 'Payment record not found.' };
    const student = state.students.find((s) => s.id === pay.studentRecordId);
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status: 'Paid', paidDate: todayISO(), method } : p
      ),
      notifications: student
        ? [
            {
              id: `nt-${Date.now()}`,
              targetRole: 'student',
              targetUserId: student.userId,
              category: 'Payment',
              title: `Receipt Issued — ${pay.receiptNumber}`,
              message: `Payment of ₹${pay.amount.toLocaleString('en-IN')} (${method}) confirmed for ${pay.billingMonth}.`,
              createdAt: nowTimestamp(),
              readBy: [],
            },
            ...prev.notifications,
          ]
        : prev.notifications,
      activityLogs: [appendLog(prev, 'Confirmed Payment', pay.receiptNumber, `Marked paid via ${method}.`), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: `Payment ${pay.receiptNumber} marked as Paid.` };
  };

  const submitReview: HostelContextValue['submitReview'] = (data) => {
    if (!currentUser || currentUser.role !== 'student' || !currentUser.studentRecordId) {
      return { ok: false, message: 'Only students can submit hostel reviews.' };
    }
    const student = state.students.find((s) => s.id === currentUser.studentRecordId);
    if (!student) return { ok: false, message: 'Student profile missing.' };
    const hostel = state.hostels.find((h) => h.id === student.currentHostelId);
    if (!data.comment.trim()) return { ok: false, message: 'Please share a short comment with your ratings.' };

    setState((prev) => ({
      ...prev,
      reviews: [
        {
          id: `rev-${Date.now()}`,
          studentRecordId: student.id,
          studentName: student.fullName,
          hostelId: student.currentHostelId,
          hostelName: hostel?.name || 'Hostel',
          foodRating: data.foodRating,
          cleanlinessRating: data.cleanlinessRating,
          facilityRating: data.facilityRating,
          comment: data.comment.trim(),
          createdAt: todayISO(),
        },
        ...prev.reviews,
      ],
    }));
    return { ok: true, message: 'Thank you! Your feedback has been submitted.' };
  };

  const respondToReview = (reviewId: string, response: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized.' };
    }
    if (!response.trim()) return { ok: false, message: 'Please enter a response message.' };
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === reviewId ? { ...r, wardenResponse: response.trim(), respondedAt: todayISO() } : r
      ),
    }));
    return { ok: true, message: 'Feedback response saved.' };
  };

  const addRoom: HostelContextValue['addRoom'] = (data) => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized.' };
    }
    if (!data.roomNumber.trim() || data.capacity < 1) {
      return { ok: false, message: 'Enter a valid room number and capacity (>= 1).' };
    }
    if (state.rooms.some((r) => r.hostelId === data.hostelId && r.roomNumber.toLowerCase() === data.roomNumber.trim().toLowerCase())) {
      return { ok: false, message: `Room ${data.roomNumber} already exists in this hostel.` };
    }
    setState((prev) => ({
      ...prev,
      rooms: [
        ...prev.rooms,
        {
          id: `r-${Date.now()}`,
          hostelId: data.hostelId,
          roomNumber: data.roomNumber.trim().toUpperCase(),
          floor: Number(data.floor) || 1,
          capacity: Number(data.capacity),
          occupied: 0,
          roomType: data.roomType,
          monthlyRent: Number(data.monthlyRent) || 6000,
          status: 'Available',
        },
      ],
    }));
    return { ok: true, message: `Room ${data.roomNumber.trim().toUpperCase()} added.` };
  };

  const updateRoom: HostelContextValue['updateRoom'] = (roomId, updates) => {
    const room = state.rooms.find((r) => r.id === roomId);
    if (!room) return { ok: false, message: 'Room not found.' };
    if (updates.capacity !== undefined && updates.capacity < room.occupied) {
      return { ok: false, message: `Capacity cannot be lower than current occupancy (${room.occupied}).` };
    }
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => {
        if (r.id !== roomId) return r;
        const nextCap = updates.capacity ?? r.capacity;
        const nextStatus = updates.status ?? (r.occupied >= nextCap ? 'Full' : 'Available');
        return { ...r, ...updates, capacity: nextCap, status: nextStatus };
      }),
    }));
    return { ok: true, message: `Room ${room.roomNumber} updated.` };
  };

  const addHostel: HostelContextValue['addHostel'] = (data) => {
    if (!currentUser || currentUser.role !== 'union_leader') {
      return { ok: false, message: 'Only the Union Leader can add hostels.' };
    }
    const newId = `h-${Date.now().toString().slice(-4)}`;
    setState((prev) => ({
      ...prev,
      hostels: [
        ...prev.hostels,
        {
          ...data,
          id: newId,
          occupied: 0,
          wardenId: '',
          wardenName: data.wardenName || 'Unassigned',
          wardenEmail: data.wardenEmail || 'pending@hostel360.demo',
          wardenPhone: data.wardenPhone || '—',
        },
      ],
      activityLogs: [appendLog(prev, 'Added Hostel', newId, `Created hostel ${data.name}.`), ...prev.activityLogs.slice(0, 49)],
    }));
    return { ok: true, message: `${data.name} added to the HOSTEL 360 network.` };
  };

  const updateHostel = (hostelId: string, updates: Partial<Hostel>): ActionResult => {
    if (!currentUser || currentUser.role !== 'union_leader') {
      return { ok: false, message: 'Only the Union Leader can modify hostel configuration.' };
    }
    setState((prev) => ({
      ...prev,
      hostels: prev.hostels.map((h) => (h.id === hostelId ? { ...h, ...updates } : h)),
    }));
    return { ok: true, message: 'Hostel details updated.' };
  };

  const deactivateHostel = (hostelId: string): ActionResult => {
    if (!currentUser || currentUser.role !== 'union_leader') {
      return { ok: false, message: 'Only the Union Leader can deactivate hostels.' };
    }
    const activeCount = state.students.filter((s) => s.currentHostelId === hostelId && s.status === 'Active').length;
    if (activeCount > 0) {
      return {
        ok: false,
        message: `Safeguard blocked: ${activeCount} tracked active student record(s) remain assigned here. Transfer residents before deactivating.`,
      };
    }
    setState((prev) => ({
      ...prev,
      hostels: prev.hostels.map((h) => (h.id === hostelId ? { ...h, status: h.status === 'Inactive' ? 'Active' : 'Inactive' } : h)),
    }));
    return { ok: true, message: 'Hostel status toggled.' };
  };

  const addWarden: HostelContextValue['addWarden'] = (data) => {
    if (!currentUser || currentUser.role !== 'union_leader') {
      return { ok: false, message: 'Only the Union Leader can add wardens.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase())) {
      return { ok: false, message: 'An account with this email already exists.' };
    }
    const hostel = state.hostels.find((h) => h.id === data.hostelId);
    const wardenId = `w-${Date.now().toString().slice(-4)}`;
    const userId = `u-w-${Date.now().toString().slice(-4)}`;
    setState((prev) => ({
      ...prev,
      wardens: [
        ...prev.wardens,
        {
          id: wardenId,
          userId,
          fullName: data.fullName.trim(),
          email: data.email.trim().toLowerCase(),
          phone: data.phone.trim(),
          hostelId: data.hostelId,
          hostelName: hostel?.name || 'Unassigned',
          officeHours: data.officeHours.trim() || '9:00 AM – 6:00 PM',
          active: true,
          joinedAt: todayISO(),
          lastActivity: nowTimestamp(),
        },
      ],
      users: [
        ...prev.users,
        {
          id: userId,
          email: data.email.trim().toLowerCase(),
          passwordHash: demoHash('Warden@360'),
          role: 'warden',
          name: data.fullName.trim(),
          active: true,
          hostelId: data.hostelId,
          createdAt: todayISO(),
        },
      ],
      hostels: prev.hostels.map((h) =>
        h.id === data.hostelId
          ? { ...h, wardenId, wardenName: data.fullName.trim(), wardenEmail: data.email.trim().toLowerCase(), wardenPhone: data.phone.trim() }
          : h
      ),
    }));
    return { ok: true, message: `Warden ${data.fullName.trim()} added (demo default password: Warden@360).` };
  };

  const updateWarden: HostelContextValue['updateWarden'] = (wardenId, updates) => {
    if (!currentUser || currentUser.role !== 'union_leader') {
      return { ok: false, message: 'Unauthorized.' };
    }
    const target = state.wardens.find((w) => w.id === wardenId);
    if (!target) return { ok: false, message: 'Warden not found.' };
    const nextHostel = updates.hostelId ? state.hostels.find((h) => h.id === updates.hostelId) : undefined;
    setState((prev) => ({
      ...prev,
      wardens: prev.wardens.map((w) =>
        w.id === wardenId
          ? { ...w, ...updates, hostelName: nextHostel?.name || w.hostelName }
          : w
      ),
      users: prev.users.map((u) =>
        u.id === target.userId
          ? {
              ...u,
              name: updates.fullName ?? u.name,
              active: updates.active ?? u.active,
              hostelId: updates.hostelId ?? u.hostelId,
            }
          : u
      ),
    }));
    return { ok: true, message: 'Warden account updated.' };
  };

  const createAnnouncement: HostelContextValue['createAnnouncement'] = (data) => {
    if (!currentUser || (currentUser.role !== 'union_leader' && currentUser.role !== 'warden')) {
      return { ok: false, message: 'Unauthorized.' };
    }
    if (!data.title.trim() || !data.body.trim()) {
      return { ok: false, message: 'Title and message body are required.' };
    }
    const targetHostelId = currentUser.role === 'warden' ? currentUser.hostelId || 'all' : data.hostelId;
    const hostelName = targetHostelId === 'all' ? 'All 10 Hostels' : state.hostels.find((h) => h.id === targetHostelId)?.name || 'Hostel';
    setState((prev) => ({
      ...prev,
      announcements: [
        {
          id: `an-${Date.now()}`,
          hostelId: targetHostelId,
          hostelName,
          authorName: currentUser.name,
          authorRole: currentUser.role === 'union_leader' ? 'Union Leader' : 'Warden',
          title: data.title.trim(),
          body: data.body.trim(),
          priority: data.priority,
          createdAt: todayISO(),
        },
        ...prev.announcements,
      ],
      notifications: [
        {
          id: `nt-${Date.now()}`,
          targetRole: targetHostelId === 'all' ? 'all' : 'student',
          targetHostelId: targetHostelId === 'all' ? undefined : targetHostelId,
          category: 'Announcement',
          title: data.title.trim(),
          message: data.body.trim().slice(0, 140),
          createdAt: nowTimestamp(),
          readBy: [],
        },
        ...prev.notifications,
      ],
    }));
    return { ok: true, message: `Announcement published to ${hostelName}.` };
  };

  const markNotificationRead = (notificationId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId && !n.readBy.includes(currentUser.id)
          ? { ...n, readBy: [...n.readBy, currentUser.id] }
          : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    const ids = new Set(visibleNotifications.map((n) => n.id));
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        ids.has(n.id) && !n.readBy.includes(currentUser.id)
          ? { ...n, readBy: [...n.readBy, currentUser.id] }
          : n
      ),
    }));
  };

  const updateSettings = (updates: Partial<SystemSettings>): ActionResult => {
    if (!currentUser || currentUser.role !== 'union_leader') {
      return { ok: false, message: 'Only the Union Leader can update system settings.' };
    }
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...updates } }));
    return { ok: true, message: 'System settings saved.' };
  };

  const updateStudentProfile: HostelContextValue['updateStudentProfile'] = (studentRecordId, updates) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === studentRecordId ? { ...s, ...updates } : s)),
    }));
    return { ok: true, message: 'Profile details updated.' };
  };

  const allocateStudentRoom = (studentRecordId: string, newRoomId: string): ActionResult => {
    if (!currentUser || (currentUser.role !== 'warden' && currentUser.role !== 'union_leader')) {
      return { ok: false, message: 'Unauthorized.' };
    }
    const student = state.students.find((s) => s.id === studentRecordId);
    const nextRoom = state.rooms.find((r) => r.id === newRoomId);
    if (!student || !nextRoom) return { ok: false, message: 'Student or room not found.' };
    if (nextRoom.hostelId !== student.currentHostelId) {
      return { ok: false, message: 'Use the inter-hostel Transfer workflow to move students between hostels.' };
    }
    if (nextRoom.occupied >= nextRoom.capacity) {
      return { ok: false, message: `Room ${nextRoom.roomNumber} is full.` };
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === student.id ? { ...s, currentRoomId: nextRoom.id, currentRoomNumber: nextRoom.roomNumber } : s
      ),
      rooms: prev.rooms.map((r) => {
        if (r.id === student.currentRoomId) {
          const occ = Math.max(0, r.occupied - 1);
          return { ...r, occupied: occ, status: occ >= r.capacity ? 'Full' : 'Available' };
        }
        if (r.id === nextRoom.id) {
          const occ = r.occupied + 1;
          return { ...r, occupied: occ, status: occ >= r.capacity ? 'Full' : 'Available' };
        }
        return r;
      }),
    }));
    return { ok: true, message: `${student.fullName} reassigned to Room ${nextRoom.roomNumber}.` };
  };

  return (
    <HostelContext.Provider
      value={{
        state,
        currentUser,
        darkMode,
        toggleDarkMode,
        login,
        logout,
        resetDemoState,
        requestPasswordReset,
        changePassword,
        submitContactMessage,
        submitJoiningRequest,
        approveJoiningRequest,
        rejectJoiningRequest,
        submitTransferRequest,
        markTransferUnderReview,
        approveTransferRequest,
        rejectTransferRequest,
        submitComplaint,
        updateComplaint,
        escalateComplaint,
        addPaymentRecord,
        markPaymentPaid,
        submitReview,
        respondToReview,
        addRoom,
        updateRoom,
        addHostel,
        updateHostel,
        deactivateHostel,
        addWarden,
        updateWarden,
        createAnnouncement,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        updateStudentProfile,
        allocateStudentRoom,
        unreadNotificationCount,
        visibleNotifications,
      }}
    >
      {children}
    </HostelContext.Provider>
  );
}

export function useHostel() {
  const ctx = useContext(HostelContext);
  if (!ctx) throw new Error('useHostel must be used within HostelProvider');
  return ctx;
}
