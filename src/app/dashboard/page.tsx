"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = { full_name: string; role: "student" | "teacher" | "admin" };
type News = { id: number; title: string; content: string | null };

const roleLabel = {
  student: "Sinh viên",
  teacher: "Giảng viên",
  admin: "Quản trị khoa",
};

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      const { data } = await supabase
        .from("profiles").select("*").eq("id", user.id).single();
        const check = await supabase.from("profiles").select("*").eq("id", user.id);
if (check.error) alert(check.error.message);
else if (check.data.length === 0) alert("Không có hồ sơ cho id: " + user.id);
      const list = await supabase.from("announcements").select("*")
        .order("created_at", { ascending: false });
      setProfile(data);
      setNews(list.data ?? []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) return <p className="p-6">Đang tải...</p>;
  if (!profile) return <p className="p-6">Không tìm thấy hồ sơ người dùng.</p>;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-blue-700 px-6 py-3 text-white">
        <span className="font-semibold">Quản lý đồ án - Khoa CNTT ĐH Hải Phòng</span>
        <div className="flex items-center gap-4 text-sm">
          <span>{profile.full_name} ({roleLabel[profile.role]})</span>
          <Link href="/doi-mat-khau" className="underline">Đổi mật khẩu</Link>
          <button onClick={logout} className="rounded bg-white/20 px-3 py-1">
            Đăng xuất
          </button>
        </div>
      </header>

      <section className="max-w-3xl p-6">
        {profile.role === "admin" && (
          <Link href="/admin/users"
            className="mb-6 inline-block rounded-lg bg-blue-600 px-4 py-2 text-white">
            Vào trang quản trị
          </Link>
        )}
        <h2 className="mb-3 text-xl font-bold">Thông báo</h2>
        {news.length === 0 && <p>Chưa có thông báo.</p>}
        {news.map((n) => (
          <article key={n.id} className="mb-3 bg-white p-4 shadow">
            <h3 className="font-semibold">{n.title}</h3>
            <p className="whitespace-pre-line text-sm">{n.content}</p>
          </article>
        ))}
      </section>
    </main>
  );
}