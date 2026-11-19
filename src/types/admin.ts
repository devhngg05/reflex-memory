import type { SiteSettings, StudySetAuthor } from "@/types/student";

export type { SiteSettings, StudySetAuthor };

export interface UpdateSiteSettingsInput {
  siteName?: string;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  tagline?: string | null;
}

export type AdminSummary = { students: number; studySets: number; questions: number; openReports: number };
export type AdminStudent = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  school?: string | null;
  role: "STUDENT" | "ADMIN";
  status: "ACTIVE" | "BLOCKED";
  xp: number;
  level: number;
  createdAt: string;
};
export type AdminStudySet = {
  id: string;
  title: string;
  creatorName: string;
  author?: StudySetAuthor;
  isOfficial: boolean;
  status: string;
  createdAt: string;
  questionCount: number;
};
export type AdminQuestion = {
  id: string;
  nodeId: string;
  topicName: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation: string | null;
  isVerified: boolean;
};
export type AdminSetDetail = {
  id: string;
  title: string;
  isOfficial: boolean;
  status: string;
  author?: StudySetAuthor;
  questions: AdminQuestion[];
};
export type AdminReport = {
  id: string;
  reason: string;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  createdAt: string;
  userName: string;
  userEmail: string;
  questionId: string;
  questionText: string;
  setId: string;
  setTitle: string;
  topicName: string;
};
export type Pagination = { total: number; page: number; limit: number };
export type AdminUsersResponse = Pagination & { users: AdminStudent[]; summary: AdminSummary };
export type AdminSetsResponse = Pagination & { sets: AdminStudySet[]; detail: AdminSetDetail | null };
export type AdminReportsResponse = Pagination & { reports: AdminReport[] };
