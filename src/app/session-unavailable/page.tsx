import { T } from "@/lib/i18n";
import Link from "next/link";

export default function SessionUnavailablePage() {
  return <main className="m-auto max-w-md space-y-4 p-6">
    <h1 className="text-xl font-bold"><T message={"Tạm thời chưa thể xác thực phiên"} /></h1>
    <p><T message={"Kết nối dữ liệu đang gián đoạn. Vui lòng thử lại trong giây lát."} /></p>
    <Link className="button-primary" href="/learn"><T message={"Thử lại"} /></Link>
  </main>;
}
