"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Major = { id: number; name: string };

async function fetchMajors() {
  const { data } = await supabase.from("majors").select("*").order("name");
  return (data ?? []) as Major[];
}

export default function MajorsPage() {
  const [majors, setMajors] = useState<Major[]>([]);
  const [name, setName] = useState("");

  useEffect(() => {
    fetchMajors().then(setMajors);
  }, []);

  async function reload(error: { message: string } | null) {
    if (error) alert(error.message);
    setMajors(await fetchMajors());
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("majors").insert({ name: name.trim() });
    if (!error) setName("");
    reload(error);
  }

  async function rename(m: Major) {
    const value = prompt("Tên mới", m.name)?.trim();
    if (!value) return;
    const { error } = await supabase.from("majors").update({ name: value }).eq("id", m.id);
    reload(error);
  }

  async function remove(m: Major) {
    if (!confirm(`Xoá chuyên ngành "${m.name}"?`)) return;
    const { error } = await supabase.from("majors").delete().eq("id", m.id);
    reload(error);
  }

  return (
    <div className="max-w-lg">
      <h1 className="mb-4 text-xl font-bold">Chuyên ngành</h1>
      <form onSubmit={add} className="mb-4 flex gap-2">
        <input className="flex-1 rounded border border-slate-300 px-3 py-2"
          placeholder="Tên chuyên ngành" value={name}
          onChange={(e) => setName(e.target.value)} required />
        <button className="rounded bg-blue-600 px-4 text-white">Thêm</button>
      </form>
      <ul className="bg-white shadow">
        {majors.map((m) => (
          <li key={m.id} className="flex justify-between border-b p-3">
            <span>{m.name}</span>
            <span className="space-x-3 text-sm">
              <button onClick={() => rename(m)} className="text-blue-600">Sửa</button>
              <button onClick={() => remove(m)} className="text-red-600">Xoá</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}