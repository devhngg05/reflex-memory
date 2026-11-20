import { FadeInStagger, FadeInItem, InteractiveCard } from "@/components/ui/MotionPrimitives";
import { T } from "@/lib/i18n";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Compass,


  Sparkles,
  Timer,
} from "lucide-react";
import { HomePreferences, ProductShowcase } from "@/components/features/home/ProductShowcase";
import { Badge } from "@/components/ui/Badge";
import { Brand } from "@/components/ui/Brand";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

const FEATURES = [
  {
    Icon: Sparkles,
    badge: "AI Smart Cache",
    badgeVariant: "sky" as const,
    title: "Tự tạo đề từ tài liệu cá nhân",
    description:
      "Dán giáo trình hoặc tải tệp .txt / .md để AI tự động bóc tách chủ đề và sinh 10–50 câu trắc nghiệm kèm giải thích chi tiết, gắn dấu ấn tác giả của bạn.",
  },
  {
    Icon: Timer,
    badge: "60 Giây Bùng Nổ",
    badgeVariant: "orange" as const,
    title: "Đấu trường phản xạ & Combo x5",
    description:
      "Đo tốc độ phản xạ từng câu dưới 8 giây, tích lũy chuỗi Combo x2 / x3 / x5 và tranh tài trên Bảng xếp hạng Top 20 học viên xuất sắc mỗi tuần.",
  },
  {
    Icon: Compass,
    badge: "Hồ Sơ & Chòm Sao",
    badgeVariant: "emerald" as const,
    title: "Cây Tri Thức",
    description:
      "Trực quan hóa điểm mạnh — điểm hổng qua các nhánh kiến thức, duy trì chuỗi Streak lửa với Khiên bảo vệ và xây dựng hồ sơ học tập chuyên nghiệp.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Sticky Glass Header */}
      <header className="sticky-header w-full">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex sm:justify-between px-4 py-3.5 sm:px-10">
          <div className="col-span-2 min-w-0 sm:mr-auto"><Brand /></div>

          <HomePreferences />
          <div className="grid min-w-0 grid-cols-2 gap-1.5 sm:gap-2.5 sm:flex sm:items-center">
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 whitespace-nowrap px-2 py-2 text-xs sm:px-4 sm:text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
            >
              <T message={"Đăng nhập"} />
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary whitespace-nowrap px-2 py-2 text-xs sm:px-4 sm:text-sm font-semibold text-white shadow-xs transition hover:bg-primary-hover"
            >
              <T message={"Đăng ký"} />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 sm:px-10">
        {/* Hero Section */}
        <section className="grid items-center gap-12 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <Badge
              variant="sky"
              size="lg"
              icon={<Sparkles size={13} />}
              className="max-w-full whitespace-normal text-[10px] leading-relaxed tracking-wide sm:text-xs [&>svg]:shrink-0"
            >
              <T message={"HỌC CHỦ ĐỘNG · PHẢN XẠ NHANH HƠN MỖI NGÀY"} />
            </Badge>

            <h1 className="mt-6 text-4xl font-bold leading-[1.12] tracking-tight text-slate-900 dark:text-slate-100 sm:text-6xl">
              <T message={"Hiểu sâu kiến thức."} />
              <br />
              <span className="text-primary"><T message={"Bứt phá phản xạ."} /></span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg sm:leading-8">
              <T message={"Nền tảng ôn luyện trắc nghiệm thông minh kết hợp AI tạo đề cá nhân hóa, Đấu trường 60 giây và Cây Tri Thức giúp bạn làm chủ kiến thức bền vững."} />
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link href="/register" className="button-primary">
                <T message={"Đăng ký"} /> <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-primary"
              >
                <T message={"Đăng nhập"} />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Check size={16} className="text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                <T message={"Miễn phí kho đề Official"} />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={16} className="text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                <T message={"AI sinh câu hỏi từ ghi chú riêng"} />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={16} className="text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                <T message={"Lộ trình ôn tập 7 / 30 / 60 ngày"} />
              </span>
            </div>
          </div>

          <ProductShowcase />
        </section>

        {/* Feature Cards Section */}
        <section className="border-t border-slate-200/80 dark:border-slate-800/80 py-14 sm:py-18">
          <div className="max-w-2xl">
            <span className="eyebrow"><T message={"MỘT NHỊP HỌC · NHIỀU BƯỚC TIẾN"} /></span>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              <T message={"Thiết kế tối ưu cho trí nhớ dài hạn và tốc độ làm bài"} />
            </h2>
          </div>

          <FadeInStagger className="mt-8 grid gap-6 md:grid-cols-3">
            {FEATURES.map(({ Icon, badge, badgeVariant, title, description }) => (
              <FadeInItem key={title}><InteractiveCard className="h-full rounded-xl"><Card className="flex h-full flex-col justify-between transition hover:border-orange-200 dark:hover:border-orange-800">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-tint text-primary">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <Badge variant={badgeVariant}>{badge}</Badge>
                  </div>
                  <CardTitle className="mt-4"><T message={title} /></CardTitle>
                  <CardDescription className="mt-1"><T message={description} /></CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover"
                  >
                    <T message={"Đăng ký"} /> <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card></InteractiveCard></FadeInItem>
            ))}
          </FadeInStagger>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-900/60 py-7">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-4 text-sm text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:px-10">
          <p><T message={"Reflex Memory · Học vững, phản xạ nhanh."} /></p>
          <div className="flex items-center gap-4 text-xs font-medium">
            <Link href="/login" className="hover:text-primary">
              <T message={"Đăng nhập"} />
            </Link>
            <Link href="/register" className="hover:text-primary">
              <T message={"Đăng ký"} />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
