import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <img src="/logo.png" alt="Logo Đại học Hải Phòng" className="mb-4 h-28 w-auto" />
      <h1 className="text-3xl font-bold text-blue-700">
        Quản lý đồ án khoá luận tốt nghiệp
      </h1>
      <p className="mt-2 text-slate-600">
        Khoa Công nghệ thông tin - Đại học Hải Phòng
      </p>
      <Link
        href="/login"
        className="mt-6 rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700"
      >
        Đăng nhập / Đăng ký
      </Link>
    </main>
  );
}