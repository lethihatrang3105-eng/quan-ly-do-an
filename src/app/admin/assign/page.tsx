"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Topic = {
  id: number;
  title: string;
  teacher_id: string | null;
  student: { full_name: string; student_code: string | null } | null;
};
type Teacher = { id: string; full_name: string };

async function fetchTopics() {
  const { data, error } = await supabase.from("topics")
    .select("id, title, teacher_id, student:profiles!topics_student_id_fkey(full_name, student_code)")
    .order("created_at");
  if (error) alert(error.message);
  return (data ?? []) as unknown as Topic[];
}

export default function AssignPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  useEffect(() => {
    fetchTopics().then(setTopics);
    supabase.from("profiles").select("id, full_name").eq("role", "teacher")
      .then(({ data }) => setTeachers(data ?? []));
  }, []);

  async function assign(id: number, teacherId: string) {
    const { error } = await supabase.from("topics")
      .update({ teacher_id: teacherId || null }).eq("id", id);
    if (error) alert(error.message);
    setTopics(await fetchTopics());
  }

  return (
    <div className="max-w-3xl">
      <h1 className="mb-4 text-xl font-bold">Phân công giảng viên hướng dẫn</h1>
      {topics.length === 0 && <p>Chưa có đề tài nào.</p>}
      {topics.map((t) => (
        <article key={t.id} className="mb-3 bg-white p-4 shadow">
          <h2 className="font-semibold">{t.title}</h2>
          <p className="mb-2 text-sm">
            {t.student?.full_name} ({t.student?.student_code})
          </p>
          <select className="rounded border border-slate-300 px-3 py-2"
            value={t.teacher_id ?? ""} onChange={(e) => assign(t.id, e.target.value)}>
            <option value="">-- Chưa phân công --</option>
            {teachers.map((g) => (
              <option key={g.id} value={g.id}>
                {g.full_name} (đang hướng dẫn {topics.filter((x) => x.teacher_id === g.id).length})
              </option>
            ))}
          </select>
        </article>
      ))}
    </div>
  );
}
