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
type Topic = { id: number; title: string; status: string; reports: Report[] };

async function fetchTopics(userId: string) {
  const { data, error } = await supabase.from("topics")
    .select("id, title, status, reports:progress_reports(*)")
    .eq("student_id", userId)
    .in("status", ["approved", "completed"]);
  if (error) alert(error.message);
  return (data ?? []) as Topic[];
}

export default function ReportsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [link, setLink] = useState("");

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      setTopics(await fetchTopics(user.id));
      setUserId(user.id);
    }
    load();
  }, [router]);

  async function submit(e: React.FormEvent, topicId: number) {
    e.preventDefault();
    const { error } = await supabase.from("progress_reports")
      .insert({ topic_id: topicId, title, content, file_url: link || null });
    if (error) return alert(error.message);
    setTitle("");
    setContent("");
    setLink("");
    setTopics(await fetchTopics(userId));
  }

  if (!userId) return <p className="p-6">Đang tải...</p>;

  const input = "w-full rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-800">
      <div className="mx-auto max-w-2xl">
        <Link href="/dashboard" className="text-blue-600">← Trang chính</Link>
        <h1 className="my-4 text-xl font-bold">Báo cáo tiến độ</h1>
        {topics.length === 0 && <p>Bạn cần có đề tài đã được duyệt để nộp báo cáo.</p>}
        {topics.map((t) => (
          <section key={t.id}>
            <h2 className="mb-3 font-semibold">{t.title}</h2>
            {t.status === "approved" && <form onSubmit={(e) => submit(e, t.id)}
              className="mb-6 space-y-3 rounded-xl bg-white p-4 shadow">
              <input className={input} placeholder="Tiêu đề báo cáo" value={title}
                onChange={(e) => setTitle(e.target.value)} required />
              <textarea className={input} rows={4} placeholder="Nội dung đã làm"
                value={content} onChange={(e) => setContent(e.target.value)} />
              <input className={input} type="url" placeholder="Link tài liệu (https://...)"
                value={link} onChange={(e) => setLink(e.target.value)} />
              <button className="rounded bg-blue-600 px-4 py-2 text-white">Nộp báo cáo</button>
            </form>}
            {t.reports.map((r) => (
              <article key={r.id} className="mb-3 rounded-xl bg-white p-4 text-sm shadow">
                <b>{r.title}</b>
                <p className="whitespace-pre-line">{r.content}</p>
                {r.file_url && /^https?:\/\//i.test(r.file_url) && (
                  <a href={r.file_url} target="_blank" rel="noreferrer"
                    className="text-blue-600 underline">Xem tài liệu</a>
                )}
                <p>Nhận xét: {r.teacher_feedback ?? "Chưa có"}</p>
              </article>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
