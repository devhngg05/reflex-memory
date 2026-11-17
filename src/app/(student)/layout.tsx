import type { ReactNode } from "react";
import { ProtectedShell } from "@/components/features/auth/ProtectedShell";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return <ProtectedShell>{children}</ProtectedShell>;
}
