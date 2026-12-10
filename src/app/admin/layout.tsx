"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const menu = [
  { href: "/admin/users", label: "Người dùng" },
  { href: "/admin/majors", label: "Chuyên ngành" },
  { href: "/admin/batches", label: "Đợt đồ án" },
  { href: "/admin/announcements", label: "Thông báo" },
  { href: "/admin/assign", label: "Phân công" },
  { href: "/admin/committees", label: "Hội đồng" },
  { href: "/admin/defense", label: "Phản biện" },
  { href: "/admin/stats", label: "Thống kê" },
  { href: "/admin/accounts", label: "Cấp tài khoản" },
  { href: "/admin/print", label: "In bảng điểm" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      const { data } = await supabase
        .from("profiles").select("role").eq("id", user.id).single();
      if (data?.role !== "admin") return router.replace("/dashboard");
      setAllowed(true);
    }
    check();
  }, [router]);

  if (!allowed) return <p className="p-6">Đang kiểm tra quyền...</p>;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <nav className="print:hidden flex flex-wrap gap-4 bg-blue-700 px-6 py-3 text-sm text-white">
        <Link href="/dashboard" className="font-semibold">← Trang chính</Link>
        {menu.map((m) => (
          <Link key={m.href} href={m.href}
            className={pathname === m.href ? "font-bold underline" : ""}>
            {m.label}
          </Link>
        ))}
      </nav>
      <section className="p-6">{children}</section>
    </main>
  );
}
