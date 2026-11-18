"use client";

import { useState } from "react";
import { Tabs } from "@/components/ui/Tabs";
import { StudySetList } from "@/components/features/learn/StudySetList";
import { CreateStudySetForm } from "@/components/features/learn/CreateStudySetForm";

export function LearnHub() {
  const [activeTab, setActiveTab] = useState("official");
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="space-y-8">
      <Tabs
        tabs={[
          {
            id: "official",
            label: "📚 Bộ Đề Chuẩn",
            content: <StudySetList refreshKey={refreshKey} isOfficialFilter={true} />,
          },
          {
            id: "create",
            label: "✨ Tự Tạo Từ Tài Liệu",
            content: <CreateStudySetForm onCreated={() => setRefreshKey((k) => k + 1)} />,
          },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div>
        <h2 className="text-lg font-semibold text-slate-900">Bộ đề đang học</h2>
        <StudySetList refreshKey={refreshKey} isOfficialFilter={false} />
      </div>
    </div>
  );
}
