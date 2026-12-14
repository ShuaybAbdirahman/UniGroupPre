export type GroupCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

export type LoginMode = 'id' | 'name';

export const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export interface Student {
  studentId: string;
  fullName: string;
  group: GroupCode;
  batch: string;
}

export interface AssignmentQuestion {
  id: string;
  number: number;
  prompt: string;
  rubricPrompt: string;
  checklistItems: string[];
  modelAnswer?: string;
}

export interface GroupData {
  code: GroupCode;
  questions: AssignmentQuestion[];
  votes: Record<string, string>; // voterStudentId -> candidateStudentId
  manualLeaderId: string | null;
  electionLocked: boolean;
  groupAccessLocked?: boolean;
}

export interface QuestionPractice {
  draftAnswer: string;
  selfEvalNote: string;
  checkedRubric: boolean[];
  isReady: boolean;
  updatedAt: string;
}

export interface CourseInfo {
  title: string;
  assignmentTitle: string;
  instructions: string;
}

export interface PublicAppInfo {
  courseInfo: CourseInfo;
  deadlineIso: string;
  appClosed?: boolean;
}

export interface StudentWorkspace {
  courseInfo: CourseInfo;
  deadlineIso: string;
  student: Student;
  groupMembers: Student[];
  groupData: GroupData;
  practiceMap: Record<string, QuestionPractice>;
}

export type ActivityAction =
  | 'login'
  | 'questions_visit'
  | 'election_visit'
  | 'vote_cast'
  | 'practice_save';

export interface ActivityEvent {
  id: string;
  studentId: string;
  fullName: string;
  group: GroupCode;
  action: ActivityAction;
  detail?: string;
  timestamp: string;
}

export interface StudentActivityStats {
  student: Student;
  loginCount: number;
  questionsVisits: number;
  electionVisits: number;
  practiceSaves: number;
  hasVoted: boolean;
  readyCount: number;
  lastAction: ActivityAction | null;
  lastActiveAt: string | null;
}

export interface ActivityOverview {
  uniqueUsersLoggedIn: number;
  totalLogins: number;
  uniqueQuestionsVisitors: number;
  totalQuestionsVisits: number;
  uniqueElectionVisitors: number;
  totalEvents: number;
  studentStats: StudentActivityStats[];
  recentEvents: ActivityEvent[];
}

export interface AppState {
  courseInfo: CourseInfo;
  deadlineIso: string;
  appClosed?: boolean;
  roster: Student[];
  groups: Record<GroupCode, GroupData>;
  practiceProgress: Record<string, Record<string, QuestionPractice>>; // studentId -> questionId -> practice
  activityLog?: ActivityEvent[];
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
  totalSeconds: number;
}

export interface LeaderStanding {
  student: Student;
  votes: number;
  isLeader: boolean;
  isTied: boolean;
}

export interface ElectionSummary {
  totalMembers: number;
  totalVotesCast: number;
  isLocked: boolean;
  hasTie: boolean;
  tiedCandidateIds: string[];
  leader: Student | null;
  leaderSource: 'admin' | 'votes' | 'none';
  standings: LeaderStanding[];
}

export interface ReadinessSummary {
  readyCount: number;
  draftedCount: number;
  totalQuestions: number;
  percentage: number;
}
