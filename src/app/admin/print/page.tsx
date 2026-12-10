"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { finalGrade, type Score } from "@/lib/grade";

type Topic = {
  id: number; title: string; committee_id: number;
  student: { full_name: string; student_code: string | null } | null;
  scores: Score[];
};

function average(scores: Score[], type: string) {
  const list = scores.filter((s) => s.score_type === type);
  if (list.length === 0) return "";
  return (list.reduce((sum, s) => sum + Number(s.score), 0) / list.length).toFixed(2);
}

export default function PrintPage() {
  const [committees, setCommittees] = useState<{ id: number; name: string }[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    supabase.from("committees").select("id, name").order("id")
      .then(({ data }) => setCommittees(data ?? []));
    supabase.from("topics")
      .select("id, title, committee_id, student:profiles!topics_student_id_fkey(full_name, student_code), scores(score_type, score)")
      .not("committee_id", "is", null)
      .then(({ data, error }) => {
        if (error) alert(error.message);
        setTopics((data ?? []) as unknown as Topic[]);
      });
  }, []);

  const shown = topics.filter((t) => String(t.committee_id) === selected);
  const cell = "border border-black p-2";

  return (
    <div className="bg-white p-4 text-black">
      <div className="mb-4 flex gap-2 print:hidden">
        <select className="rounded border px-3 py-2" value={selected}
          onChange={(e) => setSelected(e.target.value)}>
          <option value="">-- Chọn hội đồng --</option>
          {committees.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button onClick={() => window.print()} disabled={!selected}
          className="rounded bg-blue-600 px-4 text-white disabled:opacity-50">In</button>
      </div>

      <p className="font-bold">TRƯỜNG ĐẠI HỌC HẢI PHÒNG</p>
      <p className="font-bold">KHOA CÔNG NGHỆ THÔNG TIN</p>
      <h1 className="my-4 text-center text-xl font-bold">BẢNG ĐIỂM ĐỒ ÁN TỐT NGHIỆP</h1>
      <p className="mb-2">{committees.find((c) => String(c.id) === selected)?.name}</p>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            {["STT", "Mã SV", "Họ tên", "Đề tài", "Hướng dẫn", "Phản biện", "Hội đồng", "Tổng kết"]
              .map((h) => <th key={h} className={cell}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {shown.map((t, i) => (
            <tr key={t.id}>
              <td className={cell}>{i + 1}</td>
              <td className={cell}>{t.student?.student_code}</td>
              <td className={cell}>{t.student?.full_name}</td>
              <td className={cell}>{t.title}</td>
              <td className={cell}>{average(t.scores, "advisor")}</td>
              <td className={cell}>{average(t.scores, "reviewer")}</td>
              <td className={cell}>{average(t.scores, "committee")}</td>
              <td className={cell}>{finalGrade(t.scores)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-8 flex justify-between text-center font-bold">
        <p>THƯ KÝ HỘI ĐỒNG</p>
        <p>CHỦ TỊCH HỘI ĐỒNG</p>
      </div>
    </div>
  );
}
