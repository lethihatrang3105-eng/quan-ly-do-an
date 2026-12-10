"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { finalGrade, type Score } from "@/lib/grade";

type Topic = {
  id: number; title: string; status: string;
  student: { full_name: string; student_code: string | null } | null;
  teacher: { full_name: string } | null;
  major: { name: string } | null;
  batch: { name: string } | null;
  scores: Score[];
};

const statusName: Record<string, string> = {
  pending: "Chờ duyệt", approved: "Đã duyệt", rejected: "Bị từ chối", completed: "Hoàn thành",
};

export default function StatsPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    supabase.from("topics")
      .select("*, student:profiles!topics_student_id_fkey(full_name, student_code), teacher:profiles!topics_teacher_id_fkey(full_name), major:majors(name), batch:batches(name), scores(score_type, score)")
      .order("id")
      .then(({ data, error }) => {
        if (error) alert(error.message);
        setTopics((data ?? []) as Topic[]);
      });
  }, []);

  const k = keyword.toLowerCase();
  const shown = topics.filter((t) =>
    (!status || t.status === status) &&
    `${t.title} ${t.student?.full_name} ${t.student?.student_code} ${t.teacher?.full_name}`
      .toLowerCase().includes(k)
  );

  function exportCsv() {
    const rows = [
      ["Mã SV", "Họ tên", "Đề tài", "Đợt", "Chuyên ngành", "GVHD", "Trạng thái", "Điểm"],
      ...shown.map((t) => [
        t.student?.student_code, t.student?.full_name, t.title, t.batch?.name,
        t.major?.name, t.teacher?.full_name, statusName[t.status], finalGrade(t.scores),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => {
      let s = String(v ?? "");
      if (/^\d{8,}$/.test(s)) s = `="${s}"`;
      else if (/^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    }).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "danh-sach-de-tai.csv";
    a.click();
  }

  const input = "rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Tra cứu và thống kê</h1>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="bg-white p-4 shadow">Tổng đề tài: <b>{topics.length}</b></div>
        {Object.entries(statusName).map(([key, name]) => (
          <div key={key} className="bg-white p-4 shadow">
            {name}: <b>{topics.filter((t) => t.status === key).length}</b>
          </div>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className={input} placeholder="Tìm đề tài, mã SV, tên" value={keyword}
          onChange={(e) => setKeyword(e.target.value)} />
        <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(statusName).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
        <button onClick={exportCsv} className="rounded bg-green-600 px-4 text-white">Xuất Excel (CSV)</button>
      </div>
      {shown.map((t) => (
        <div key={t.id} className="mb-2 bg-white p-3 text-sm shadow">
          <b>{t.title}</b>
          <p>
            {t.student?.full_name} ({t.student?.student_code}) · GVHD: {t.teacher?.full_name ?? "Chưa có"} · {statusName[t.status]} · Điểm: {finalGrade(t.scores) ?? "-"}
          </p>
        </div>
      ))}
    </div>
  );
}
