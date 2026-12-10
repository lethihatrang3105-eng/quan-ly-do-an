"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { finalGrade } from "@/lib/grade";

type Score = {
  id: number; scorer_id: string; score_type: string; score: number;
  comment: string | null; scorer: { full_name: string } | null;
};
type Topic = {
  id: number; title: string; status: string; student_id: string;
  teacher_id: string | null; reviewer_id: string | null;
  student: { full_name: string; student_code: string | null } | null;
  committee: { committee_members: { teacher_id: string }[] } | null;
  scores: Score[];
};

const typeName: Record<string, string> = {
  advisor: "Hướng dẫn", reviewer: "Phản biện", committee: "Hội đồng",
};

async function fetchTopics() {
  const { data, error } = await supabase.from("topics")
    .select("*, student:profiles!topics_student_id_fkey(full_name, student_code), committee:committees(committee_members(teacher_id)), scores(*, scorer:profiles(full_name))")
    .in("status", ["approved", "completed"]).order("id");
  if (error) alert(error.message);
  return (data ?? []) as Topic[];
}

export default function ScoresPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("");
  const [topics, setTopics] = useState<Topic[]>([]);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      setRole(data?.role ?? "");
      setTopics(await fetchTopics());
      setUserId(user.id);
    }
    load();
  }, [router]);

  async function save(e: React.FormEvent<HTMLFormElement>, topicId: number, type: string) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const { error } = await supabase.from("scores").upsert(
      {
        topic_id: topicId, scorer_id: userId, score_type: type,
        score: Number(data.get("score")), comment: String(data.get("comment")),
      },
      { onConflict: "topic_id,scorer_id,score_type" }
    );
    alert(error ? error.message : "Đã lưu điểm");
    setTopics(await fetchTopics());
  }

  function myTypes(t: Topic) {
    const types: string[] = [];
    if (t.teacher_id === userId) types.push("advisor");
    if (t.reviewer_id === userId) types.push("reviewer");
    if (t.committee?.committee_members.some((m) => m.teacher_id === userId)) types.push("committee");
    return types;
  }

  if (!userId) return <p className="p-6">Đang tải...</p>;

  const input = "rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-800">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="text-blue-600">← Trang chính</Link>
        <h1 className="my-4 text-xl font-bold">Điểm đồ án</h1>
        {topics.length === 0 && <p>Chưa có đề tài nào.</p>}
        {topics.map((t) => (
          <article key={t.id} className="mb-4 rounded-xl bg-white p-4 shadow">
            <b>{t.title}</b>
            <p className="text-sm">{t.student?.full_name} ({t.student?.student_code})</p>
            {t.scores.map((s) => (
              <p key={s.id} className="text-sm">
                {typeName[s.score_type]} - {s.scorer?.full_name}: <b>{s.score}</b> {s.comment}
              </p>
            ))}
            {(role === "student" || role === "admin") && (
              <p className="mt-2 font-semibold">Tổng kết: {finalGrade(t.scores) ?? "Chưa đủ điểm"}</p>
            )}
            {role === "teacher" && myTypes(t).map((type) => {
              const old = t.scores.find((s) => s.score_type === type && s.scorer_id === userId);
              return (
                <form key={type} onSubmit={(e) => save(e, t.id, type)}
                  className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-24">{typeName[type]}</span>
                  <input name="score" type="number" min="0" max="10" step="0.1" required
                    placeholder="Điểm" defaultValue={old?.score} className={`${input} w-24`} />
                  <input name="comment" placeholder="Nhận xét"
                    defaultValue={old?.comment ?? ""} className={`${input} flex-1`} />
                  <button className="rounded bg-blue-600 px-3 py-2 text-white">Lưu</button>
                </form>
              );
            })}
          </article>
        ))}
      </div>
    </main>
  );
}
