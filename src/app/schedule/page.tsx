"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Topic = {
  id: number; title: string;
  student: { full_name: string; student_code: string | null } | null;
  reviewer: { full_name: string } | null;
  committee: {
    name: string; defense_date: string | null; location: string | null;
    committee_members: { member_role: string; teacher: { full_name: string } | null }[];
  } | null;
};

const roleName: Record<string, string> = { chair: "Chủ tịch", secretary: "Thư ký", member: "Uỷ viên" };

export default function SchedulePage() {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[] | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      const { data, error } = await supabase.from("topics")
        .select("id, title, student:profiles!topics_student_id_fkey(full_name, student_code), reviewer:profiles!topics_reviewer_id_fkey(full_name), committee:committees(name, defense_date, location, committee_members(member_role, teacher:profiles(full_name)))")
        .not("committee_id", "is", null);
      if (error) alert(error.message);
      const list = (data ?? []) as unknown as Topic[];
      list.sort((a, b) =>
        (a.committee?.defense_date ?? "9999").localeCompare(b.committee?.defense_date ?? "9999"));
      setTopics(list);
    }
    load();
  }, [router]);

  if (!topics) return <p className="p-6">Đang tải...</p>;

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-800">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="text-blue-600">← Trang chính</Link>
        <h1 className="my-4 text-xl font-bold">Lịch bảo vệ</h1>
        {topics.length === 0 && <p>Chưa có lịch bảo vệ.</p>}
        {topics.map((t) => (
          <article key={t.id} className="mb-3 rounded-xl bg-white p-4 text-sm shadow">
            <p className="font-semibold text-blue-700">
              {t.committee?.defense_date?.split("-").reverse().join("/") ?? "Chưa có ngày"}
              {" · "}{t.committee?.location || "Chưa có phòng"}
            </p>
            <p className="font-semibold">{t.title}</p>
            <p>{t.student?.full_name} ({t.student?.student_code})</p>
            <p>Phản biện: {t.reviewer?.full_name ?? "Chưa phân công"}</p>
            <p>
              {t.committee?.name}: {t.committee?.committee_members
                .map((m) => `${m.teacher?.full_name} (${roleName[m.member_role]})`).join(", ")}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
