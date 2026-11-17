import Link from "next/link";
import { Brand } from "@/components/ui/Brand";

export default function ForbiddenPage() {
  return <main className="mx-auto w-full max-w-xl px-6 py-12"><Brand /><p className="eyebrow mt-20 block">403 · GIỚI HẠN TRUY CẬP</p><h1 className="mt-4 text-3xl font-semibold">Bạn không có quyền truy cập.</h1><p className="mt-4 leading-7 text-slate-500">Trang này chỉ dành cho quản trị viên. Bạn có thể tiếp tục tại không gian học tập.</p><Link href="/learn" className="button-primary mt-8">Về trang học tập</Link></main>;
}
