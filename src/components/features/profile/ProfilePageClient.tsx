"use client";

import { useLanguage } from "@/lib/i18n";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProfileHeader } from "@/components/features/profile/ProfileHeader";
import { ProfileTabs } from "@/components/features/profile/ProfileTabs";
import type { ProfileTabId } from "@/components/features/profile/ProfileTabs";
import type { StudySetSummary, UserProfile } from "@/types/student";

export interface ProfilePageClientProps {
  initialProfile: UserProfile;
  initialSets: StudySetSummary[];
}

export function ProfilePageClient({
  initialProfile,
  initialSets,
}: ProfilePageClientProps) {
  const view = useSearchParams().get("view");
  return <ProfileContent key={view} initialProfile={initialProfile} initialSets={initialSets} />;
}

function ProfileContent({ initialProfile, initialSets }: ProfilePageClientProps) {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [sets, setSets] = useState<StudySetSummary[]>(initialSets);
  const [activeTab, setActiveTab] = useState<ProfileTabId>("overview");

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 transition hover:text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t("Quay lại không gian học tập")}
        </Link>
      </div>

      <ProfileHeader
        profile={profile}
        onProfileUpdated={setProfile}
        onEditClick={() => setActiveTab("edit")}
      />

      <ProfileTabs
        profile={profile}
        sets={sets}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onProfileUpdated={setProfile}
        onSetsUpdated={setSets}
      />
    </div>
  );
}
