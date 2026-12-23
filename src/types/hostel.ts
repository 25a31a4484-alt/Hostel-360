export type UserRole = 'union_leader' | 'warden' | 'student';

export type PublicPage =
  | 'home'
  | 'about'
  | 'features'
  | 'hostels'
  | 'how-it-works'
  | 'contact'
  | 'login'
  | 'register'
  | 'forgot-password';

export type ComplaintCategory =
  | 'Food'
  | 'Cleanliness'
  | 'Maintenance'
  | 'Facilities'
  | 'Security'
  | 'Other';

export type ComplaintStatus = 'Pending' | 'In Progress' | 'Escalated' | 'Resolved';
export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TransferStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Completed';

export type JoiningStatus = 'Pending' | 'Under Review' | 'Approved' | 'Rejected';
export type PaymentStatus = 'Paid' | 'Pending' | 'Overdue';

export interface UserAccount {
  id: string;
  email: string;
  passwordHash: string; // Stored only for interactive demo sandbox; real PHP uses password_hash()
  role: UserRole;
  name: string;
  active: boolean;
  hostelId?: string; // Assigned hostel for wardens
  studentRecordId?: string; // Linked student profile ID
  mustChangePassword?: boolean;
  createdAt: string;
}

export interface Hostel {
  id: string;
  code: string;
  name: string;
  type: 'Men' | 'Women' | 'Co-Ed Postgraduate';
  location: string;
  zone: string;
  capacity: number;
  occupied: number;
  monthlyFee: number;
  facilities: string[];
  foodPlan: string;
  wardenId: string;
  wardenName: string;
  wardenEmail: string;
  wardenPhone: string;
  status: 'Active' | 'Maintenance' | 'Inactive';
  imageSlot: 'campus' | 'room' | 'dining' | 'lounge';
  description: string;
}

export interface Room {
  id: string;
  hostelId: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  occupied: number;
  roomType: 'Single' | 'Twin Sharing' | 'Triple Sharing' | 'Quad';
  monthlyRent: number;
  status: 'Available' | 'Full' | 'Maintenance';
}

export interface HostelHistoryRecord {
  id: string;
  studentId: string; // Permanent Student ID e.g. H360-2025-0001
  hostelId: string;
  hostelName: string;
  roomNumber: string;
  joiningDate: string;
  leavingDate: string | null;
  transferReason: string;
  approvedBy: string;
  status: 'Active' | 'Transferred' | 'Completed';
}

export interface Student {
  id: string;
  permanentStudentId: string; // Globally unique immutable ID
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  department: string;
  yearOfStudy: string;
  dateOfBirth: string;
  homeCity: string;
  guardianName: string;
  photoUrl: string;
  currentHostelId: string;
  currentRoomId: string;
  currentRoomNumber: string;
  joiningDate: string;
  status: 'Active' | 'Inactive' | 'Graduated';
  verificationToken: string; // Non-sensitive QR verification token
}

export interface Warden {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  hostelId: string;
  hostelName: string;
  officeHours: string;
  active: boolean;
  joinedAt: string;
  lastActivity: string;
}

export interface JoiningRequest {
  id: string;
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
  status: JoiningStatus;
  submittedAt: string;
  reviewedBy?: string;
  remarks?: string;
  generatedStudentId?: string;
  passwordSeed?: string;
}

export interface TransferRequest {
  id: string;
  studentRecordId: string;
  permanentStudentId: string;
  studentName: string;
  sourceHostelId: string;
  sourceHostelName: string;
  sourceRoomNumber: string;
  destinationHostelId: string;
  destinationHostelName: string;
  reason: string;
  status: TransferStatus;
  submittedAt: string;
  updatedAt: string;
  reviewedBy?: string;
  remarks?: string;
  allocatedRoomNumber?: string;
}

export interface Complaint {
  id: string;
  studentRecordId: string;
  permanentStudentId: string;
  studentName: string;
  hostelId: string;
  hostelName: string;
  roomNumber: string;
  title: string;
  category: ComplaintCategory;
  priority: PriorityLevel;
  description: string;
  attachmentName?: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
  wardenRemarks?: string;
  escalated?: boolean;
  aiClassified?: boolean;
}

export interface PaymentRecord {
  id: string;
  receiptNumber: string;
  studentRecordId: string;
  permanentStudentId: string;
  studentName: string;
  hostelId: string;
  hostelName: string;
  billingMonth: string;
  feeType: 'Hostel Fee' | 'Mess Fee' | 'Maintenance' | 'Security Deposit';
  amount: number;
  dueDate: string;
  paidDate: string | null;
  status: PaymentStatus;
  method?: 'UPI' | 'Bank Transfer' | 'Card' | 'Counter Cash';
}

export interface ReviewRecord {
  id: string;
  studentRecordId: string;
  studentName: string;
  hostelId: string;
  hostelName: string;
  foodRating: number;
  cleanlinessRating: number;
  facilityRating: number;
  comment: string;
  createdAt: string;
  wardenResponse?: string;
  respondedAt?: string;
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole | 'all';
  targetUserId?: string;
  targetHostelId?: string;
  category: 'Transfer' | 'Joining' | 'Complaint' | 'Payment' | 'Announcement';
  title: string;
  message: string;
  createdAt: string;
  readBy: string[]; // User IDs who marked read
}

export interface Announcement {
  id: string;
  hostelId: string | 'all';
  hostelName: string;
  authorName: string;
  authorRole: 'Union Leader' | 'Warden';
  title: string;
  body: string;
  priority: 'Standard' | 'Important';
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole | 'System';
  action: string;
  entity: string;
  details: string;
  timestamp: string;
}

export interface SystemSettings {
  networkName: string;
  academicYear: string;
  idPrefix: string;
  supportEmail: string;
  supportPhone: string;
  allowPublicRegistration: boolean;
  transferCooldownDays: number;
  demoModeLabel: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface Hostel360State {
  users: UserAccount[];
  hostels: Hostel[];
  rooms: Room[];
  students: Student[];
  wardens: Warden[];
  history: HostelHistoryRecord[];
  joiningRequests: JoiningRequest[];
  transferRequests: TransferRequest[];
  complaints: Complaint[];
  payments: PaymentRecord[];
  reviews: ReviewRecord[];
  notifications: NotificationItem[];
  announcements: Announcement[];
  activityLogs: ActivityLog[];
  settings: SystemSettings;
  contactMessages: ContactMessage[];
  nextStudentSeq: number;
}
