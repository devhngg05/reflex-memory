export type StudySetStatus = "PENDING" | "READY" | "FAILED";
export type KnowledgeGroup = "MASTERED" | "DEVELOPING" | "WEAK";
export type QuizMode = "daily" | "arena";
export type ReflexRating = "MASTERED" | "GOOD" | "SLOW_REFLEX" | "GUESSED" | "WEAK";
export type DurationDays = 7 | 30 | 60;

export type StudentProfile = {
  id: string;
  name: string;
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
};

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
  mode: QuizMode;
  startedAt: string;
  expiresAt: string;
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
  id: string;
  setId: string;
  topicName: string;
  coreSummary: string | null;
  orderIndex: number;
  masteryScore: number;
  attemptsCount: number;
  avgResponseTime: number;
  group: KnowledgeGroup;
};

export type AnalyticsResponse = {
  setId: string;
  title: string;
  groups: Record<KnowledgeGroup, number>;
  nodes: AnalyticsNode[];
};

export type LeaderboardRow = {
  rank: number;
  userId: string;
  name: string;
  level: number;
  score: number;
  attempts: number;
};

export type LeaderboardResponse = { weekStart: string; leaderboard: LeaderboardRow[] };

export type ReportResponse = { reportId: string };
