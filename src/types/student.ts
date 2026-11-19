export type StudySetStatus = "PENDING" | "READY" | "FAILED";
export type KnowledgeGroup = "MASTERED" | "DEVELOPING" | "WEAK";
export type KnowledgeBranch = "FOUNDATION" | "CORE" | "ADVANCED";
export type QuizMode = "daily" | "arena";
export type ReflexRating = "MASTERED" | "GOOD" | "SLOW_REFLEX" | "GUESSED" | "WEAK";
export type DurationDays = 7 | 30 | 60;
export type ExamDurationMinutes = 15 | 30 | 45 | 60;
export type StudySetDifficulty = "basic" | "applied" | "comprehensive";

export interface StudySetAuthor {
  id: string;
  name: string;
  image: string | null;
  school: string | null;
  xp: number;
  level: number;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  tagline: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface UserProfileStats {
  xp: number;
  level: number;
  streakCount: number;
  streakFreezeCount: number;
  studySetsCount: number;
  totalAttempts: number;
  completedQuizzes: number;
  averageScore: number;
  accuracyRate: number;
  avgReflexScore: number;
}

export type ActivityDay = { date: string; attempts: number; correct: number; xp: number };
export interface UserProfile {
  activity: ActivityDay[];
  id: string;
  name: string;
  email: string;
  image: string | null;
  coverImage: string | null;
  bio: string | null;
  school: string | null;
  major: string | null;
  studyGoal: string | null;
  targetScore: string | null;
  role: "STUDENT" | "ADMIN";
  status: "ACTIVE" | "BLOCKED";
  xp: number;
  level: number;
  streakCount: number;
  streakFreezeCount: number;
  lastActiveDate: string | null;
  createdAt: string;
  updatedAt: string;
  stats: UserProfileStats;
  lastStudyDate: string | null;
}

export interface UpdateUserProfileInput {
  name?: string;
  image?: string | null;
  coverImage?: string | null;
  bio?: string | null;
  school?: string | null;
  major?: string | null;
  studyGoal?: string | null;
  targetScore?: string | null;
}

export type UploadAssetType = "avatar" | "cover" | "logo";
export type UploadResponse = { url: string };

export type StudentProfile = {
  id: string;
  name: string;
  email?: string;
  image?: string | null;
  coverImage?: string | null;
  school?: string | null;
  role: "STUDENT" | "ADMIN";
  xp: number;
  level: number;
  streakCount: number;
  streakFreezeCount: number;
  lastActiveDate: string | null;
};

export type StudySetSummary = {
  id: string;
  creatorId: string;
  title: string;
  status: StudySetStatus;
  isOfficial: boolean;
  createdAt: string;
  questionCount: number;
  author: StudySetAuthor;
};

export interface StudySetDetail extends StudySetSummary {
  nodes: {
    id: string;
    topicName: string;
    coreSummary: string | null;
    orderIndex: number;
    questionCount: number;
  }[];
}

export type StudySetsResponse = {
  sets: StudySetSummary[];
  total: number;
  page: number;
  limit: number;
};

export type CreateStudySetResponse = { setId: string; reused: boolean };

export type QuizQuestion = {
  id: string;
  nodeId: string;
  questionText: string;
  options: string[];
};

export type QuizSessionResponse = {
  setId: string;
  title?: string;
  isOfficial?: boolean;
  author?: StudySetAuthor;
  mode: QuizMode;
  startedAt: string;
  expiresAt: string;
  learner: { level: number; streak: number };
  quizSessionToken: string;
  questions: QuizQuestion[];
};

export type QuizAnswer = {
  questionId: string;
  selectedIndex: number;
  responseTimeMs: number;
};

export type QuizResultItem = {
  questionId: string;
  nodeId: string;
  isCorrect: boolean;
  correctIndex: number;
  explanation: string | null;
  responseTimeMs: number;
  comboMultiplier: number;
  rating: ReflexRating;
  reflexScore: number;
  masteryDelta: number;
  xpEarned: number;
};

export type QuizSubmitResponse = {
  valid: true;
  results: QuizResultItem[];
  score: number;
  maxCombo: number;
  xpEarned: number;
  xp: number;
  level: number;
  streakCount: number;
  streakFreezeCount: number;
  lastActiveDate: string;
};

export type AnalyticsNode = {
  theorySummary: string; keyPoints: string[]; questions: string[];
  id: string;
  setId: string;
  topicName: string;
  coreSummary: string | null;
  orderIndex: number;
  masteryScore: number;
  masteryPercent: number;
  attemptsCount: number;
  avgResponseTime: number;
  group: KnowledgeGroup;
  branch: KnowledgeBranch;
};

export type AnalyticsResponse = {
  growth: {date: string; attempts: number; xp: number; accuracy: number}[];
  setId: string;
  title: string;
  groups: Record<KnowledgeGroup, number>;
  nodes: AnalyticsNode[];
};

export type LeaderboardRow = {
  rank: number;
  userId: string;
  name: string;
  image?: string | null;
  school?: string | null;
  level: number;
  score: number;
  attempts: number;
};

export type LeaderboardResponse = { weekStart: string; leaderboard: LeaderboardRow[] };

export type ReportResponse = { reportId: string };

export type EvolutionStage = 1 | 2 | 3 | 4 | 5;
export interface AcademicRank {
  name: { vi: string; en: string };
  division: string;
  index: number;
  frame: string;
  progress: number;
  evolutionProgress: number;
  evolutionStage: EvolutionStage;
}

export interface HonorStudent {
  id: string; name: string; image: string | null; xp: number; level: number;
  streak: number; accuracy: number; rank: AcademicRank;
}
