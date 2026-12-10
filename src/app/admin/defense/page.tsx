"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Topic = {
  id: number; title: string; status: string;
  teacher_id: string | null; reviewer_id: string | null; committee_id: number | null;
};

async function fetchTopics() {
  const { data, error } = await supabase.from("topics").select("*")
    .in("status", ["approved", "completed"]).order("id");
  if (error) alert(error.message);
  return (data ?? []) as Topic[];
}

export default function DefensePage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; full_name: string }[]>([]);
  const [committees, setCommittees] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    fetchTopics().then(setTopics);
    supabase.from("profiles").select("id, full_name").eq("role", "teacher")
      .then(({ data }) => setTeachers(data ?? []));
    supabase.from("committees").select("id, name").then(({ data }) => setCommittees(data ?? []));
  }, []);

  async function update(id: number, changes: Partial<Topic>) {
    const { error } = await supabase.from("topics").update(changes).eq("id", id);
    if (error) alert(error.message);
    setTopics(await fetchTopics());
  }

  const input = "rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <div className="max-w-3xl">
      <h1 className="mb-4 text-xl font-bold">Phản biện và hội đồng</h1>
      {topics.length === 0 && <p>Chưa có đề tài được duyệt.</p>}
      {topics.map((t) => (
        <article key={t.id} className="mb-3 bg-white p-4 shadow">
          <b>{t.title}</b>
          <div className="my-2 flex flex-wrap gap-2">
            <select className={input} value={t.reviewer_id ?? ""}
              onChange={(e) => update(t.id, { reviewer_id: e.target.value || null })}>
              <option value="">-- Phản biện --</option>
              {teachers.filter((g) => g.id !== t.teacher_id).map((g) => (
                <option key={g.id} value={g.id}>{g.full_name}</option>
              ))}
            </select>
            <select className={input} value={t.committee_id ?? ""}
              onChange={(e) => update(t.id, {
                committee_id: e.target.value ? Number(e.target.value) : null,
              })}>
              <option value="">-- Hội đồng --</option>
              {committees.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {t.status === "completed" ? (
            <p className="text-sm text-green-700">Đã hoàn thành</p>
          ) : (
            <button onClick={() => update(t.id, { status: "completed" })}
              className="text-sm text-blue-600">Đánh dấu hoàn thành</button>
          )}
        </article>
      ))}
    </div>
  );
}
