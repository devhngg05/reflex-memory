import Link from "next/link";
import { Zap } from "lucide-react";

export function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight">
      <span className="flex size-9 items-center justify-center rounded-xl bg-violet-600 text-white">
        <Zap size={21} fill="currentColor" aria-hidden="true" />
      </span>
      Reflex<span className="font-normal text-slate-500">Academy</span>
    </Link>
  );
}
