"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Batch = {
  id: number;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_open: boolean;
};

async function fetchBatches() {
  const { data } = await supabase.from("batches").select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as Batch[];
}

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  useEffect(() => {
    fetchBatches().then(setBatches);
  }, []);

  async function reload(error: { message: string } | null) {
    if (error) alert(error.message);
    setBatches(await fetchBatches());
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (start && end && end < start) return alert("Ngày kết thúc phải sau ngày bắt đầu");
    const { error } = await supabase.from("batches").insert({
      name: name.trim(),
      start_date: start || null,
      end_date: end || null,
    });
    if (!error) {
      setName("");
      setStart("");
      setEnd("");
    }
    reload(error);
  }

  async function toggle(b: Batch) {
    const { error } = await supabase.from("batches")
      .update({ is_open: !b.is_open }).eq("id", b.id);
    reload(error);
  }

  async function remove(b: Batch) {
    if (!confirm(`Xoá đợt "${b.name}"?`)) return;
    const { error } = await supabase.from("batches").delete().eq("id", b.id);
    reload(error);
  }

  const input = "rounded border border-slate-300 px-3 py-2";

  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 text-xl font-bold">Đợt đồ án</h1>
      <form onSubmit={add} className="mb-4 flex flex-wrap items-end gap-2">
        <input className={input} placeholder="Tên đợt" value={name}
          onChange={(e) => setName(e.target.value)} required />
        <label className="text-sm">Bắt đầu
          <input type="date" className={`${input} block`} value={start}
            onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="text-sm">Kết thúc
          <input type="date" className={`${input} block`} value={end}
            onChange={(e) => setEnd(e.target.value)} />
        </label>
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Thêm</button>
      </form>
      <ul className="bg-white shadow">
        {batches.map((b) => (
          <li key={b.id} className="flex flex-wrap justify-between gap-2 border-b p-3">
            <span>
              <b>{b.name}</b> ({b.start_date ?? "?"} đến {b.end_date ?? "?"})
            </span>
            <span className="space-x-3 text-sm">
              <button onClick={() => toggle(b)} className="text-blue-600">
                {b.is_open ? "Đang mở (bấm để đóng)" : "Đã đóng (bấm để mở)"}
              </button>
              <button onClick={() => remove(b)} className="text-red-600">Xoá</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}