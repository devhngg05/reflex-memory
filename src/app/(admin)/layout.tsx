import type { ReactNode } from "react";
import { ProtectedShell } from "@/components/features/auth/ProtectedShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ProtectedShell admin>{children}</ProtectedShell>;
}
