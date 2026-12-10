"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Member = { teacher_id: string; member_role: string; teacher: { full_name: string } | null };
type Committee = {
  id: number; name: string; defense_date: string | null; location: string | null;
  committee_members: Member[];
};

const roleName: Record<string, string> = { chair: "Chủ tịch", secretary: "Thư ký", member: "Uỷ viên" };

async function fetchCommittees() {
  const { data, error } = await supabase.from("committees")
    .select("*, committee_members(teacher_id, member_role, teacher:profiles(full_name))")
    .order("id");
  if (error) alert(error.message);
  return (data ?? []) as Committee[];
}

export default function CommitteesPage() {
  const [list, setList] = useState<Committee[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; full_name: string }[]>([]);
  const [batches, setBatches] = useState<{ id: number; name: string }[]>([]);
  const [form, setForm] = useState({ name: "", batch_id: "", defense_date: "", location: "" });

  useEffect(() => {
    fetchCommittees().then(setList);
    supabase.from("profiles").select("id, full_name").eq("role", "teacher")
      .then(({ data }) => setTeachers(data ?? []));
    supabase.from("batches").select("id, name").then(({ data }) => setBatches(data ?? []));
  }, []);

  async function reload(error: { message: string } | null) {
    if (error) alert(error.message);
    setList(await fetchCommittees());
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("committees").insert({
      name: form.name,
      batch_id: Number(form.batch_id),
      defense_date: form.defense_date || null,
      location: form.location,
    });
    if (!error) setForm({ name: "", batch_id: "", defense_date: "", location: "" });
    reload(error);
  }

  async function addMember(id: number, teacherId: string, role: string) {
    const { error } = await supabase.from("committee_members")
      .upsert({ committee_id: id, teacher_id: teacherId, member_role: role });
    reload(error);
  }

  async function removeMember(id: number, teacherId: string) {
    const { error } = await supabase.from("committee_members").delete()
      .eq("committee_id", id).eq("teacher_id", teacherId);
    reload(error);
  }

  async function remove(id: number) {
    if (!confirm("Xoá hội đồng này?")) return;
    const { error } = await supabase.from("committees").delete().eq("id", id);
    reload(error);
  }

  const input = "rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <div className="max-w-3xl">
      <h1 className="mb-4 text-xl font-bold">Hội đồng bảo vệ</h1>
      <form onSubmit={add} className="mb-6 flex flex-wrap gap-2">
        <input className={input} placeholder="Tên hội đồng" required value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select className={input} required value={form.batch_id}
          onChange={(e) => setForm({ ...form, batch_id: e.target.value })}>
          <option value="">-- Đợt --</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <input className={input} type="date" value={form.defense_date}
          onChange={(e) => setForm({ ...form, defense_date: e.target.value })} />
        <input className={input} placeholder="Phòng" value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })} />
        <button className="rounded bg-blue-600 px-4 text-white">Thêm</button>
      </form>

      {list.map((c) => (
        <article key={c.id} className="mb-3 bg-white p-4 shadow">
          <div className="flex justify-between">
            <b>{c.name}</b>
            <button onClick={() => remove(c.id)} className="text-sm text-red-600">Xoá</button>
          </div>
          <p className="text-sm">{c.defense_date} {c.location}</p>
          {c.committee_members.map((m) => (
            <p key={m.teacher_id} className="text-sm">
              {m.teacher?.full_name} ({roleName[m.member_role]}){" "}
              <button onClick={() => removeMember(c.id, m.teacher_id)} className="text-red-600">Bỏ</button>
            </p>
          ))}
          <form className="mt-2 flex flex-wrap gap-2 text-sm" onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            addMember(c.id, String(data.get("teacher")), String(data.get("role")));
          }}>
            <select name="teacher" className={input} required>
              <option value="">-- Giảng viên --</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
            <select name="role" className={input} defaultValue="member">
              <option value="chair">Chủ tịch</option>
              <option value="secretary">Thư ký</option>
              <option value="member">Uỷ viên</option>
            </select>
            <button className="text-blue-600">Thêm thành viên</button>
          </form>
        </article>
      ))}
    </div>
  );
}
