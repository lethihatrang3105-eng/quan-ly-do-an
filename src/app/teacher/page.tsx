"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Report = {
  id: number;
  title: string;
  content: string | null;
  file_url: string | null;
  teacher_feedback: string | null;
};
type Topic = {
  id: number;
  title: string;
  description: string | null;
  status: string;
  teacher_comment: string | null;
  student: { full_name: string; student_code: string | null } | null;
  reports: Report[];
};

const statusLabel: Record<string, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Bị từ chối",
  completed: "Hoàn thành",
};

async function fetchTopics(userId: string) {
  const { data, error } = await supabase.from("topics")
    .select("*, student:profiles!topics_student_id_fkey(full_name, student_code), reports:progress_reports(*)")
    .eq("teacher_id", userId)
    .order("created_at");
  if (error) alert(error.message);
  return (data ?? []) as Topic[];
}

export default function TeacherPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [topics, setTopics] = useState<Topic[]>([]);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      setTopics(await fetchTopics(user.id));
      setUserId(user.id);
    }
    load();
  }, [router]);

  async function review(t: Topic, status: "approved" | "rejected") {
    const comment = prompt("Nhận xét (có thể để trống)", t.teacher_comment ?? "");
    if (comment === null) return;
    const { error } = await supabase.from("topics")
      .update({ status, teacher_comment: comment }).eq("id", t.id);
    if (error) alert(error.message);
    setTopics(await fetchTopics(userId));
  }

  async function feedback(r: Report) {
    const text = prompt("Nhận xét báo cáo", r.teacher_feedback ?? "");
    if (text === null) return;
    const { error } = await supabase.from("progress_reports")
      .update({ teacher_feedback: text }).eq("id", r.id);
    if (error) alert(error.message);
    setTopics(await fetchTopics(userId));
  }

  if (!userId) return <p className="p-6">Đang tải...</p>;

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-800">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="text-blue-600">← Trang chính</Link>
        <h1 className="my-4 text-xl font-bold">Đề tài tôi hướng dẫn</h1>
        {topics.length === 0 && <p>Bạn chưa được phân công đề tài nào.</p>}
        {topics.map((t) => (
          <article key={t.id} className="mb-4 rounded-xl bg-white p-4 shadow">
            <h2 className="font-semibold">{t.title}</h2>
            <p className="text-sm">{t.student?.full_name} ({t.student?.student_code})</p>
            <p className="whitespace-pre-line text-sm">{t.description}</p>
            <p className="text-sm">Trạng thái: <b>{statusLabel[t.status]}</b></p>
            {t.teacher_comment && <p className="text-sm">Nhận xét: {t.teacher_comment}</p>}
            <div className="my-2 space-x-3">
              <button onClick={() => review(t, "approved")}
                className="rounded bg-green-600 px-3 py-1 text-sm text-white">Duyệt</button>
              <button onClick={() => review(t, "rejected")}
                className="rounded bg-red-600 px-3 py-1 text-sm text-white">Từ chối</button>
            </div>
            {t.reports.map((r) => (
              <div key={r.id} className="mt-2 border-t pt-2 text-sm">
                <b>{r.title}</b>
                <p className="whitespace-pre-line">{r.content}</p>
                {r.file_url && /^https?:\/\//i.test(r.file_url) && (
                  <a href={r.file_url} target="_blank" rel="noreferrer"
                    className="text-blue-600 underline">Xem tài liệu</a>
                )}
                {r.teacher_feedback && <p>Nhận xét: {r.teacher_feedback}</p>}
                <button onClick={() => feedback(r)} className="block text-blue-600">
                  Nhận xét báo cáo
                </button>
              </div>
            ))}
          </article>
        ))}
      </div>
    </main>
  );
}
