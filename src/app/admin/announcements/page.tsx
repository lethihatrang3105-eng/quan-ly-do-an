"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type News = { id: number; title: string; content: string | null };

async function fetchNews() {
  const { data } = await supabase.from("announcements").select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as News[];
}

export default function AnnouncementsPage() {
  const [news, setNews] = useState<News[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  useEffect(() => {
    fetchNews().then(setNews);
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("announcements")
      .insert({ title, content, created_by: user?.id });
    if (error) return alert(error.message);
    setTitle("");
    setContent("");
    setNews(await fetchNews());
  }

  async function remove(id: number) {
    if (!confirm("Xoá thông báo này?")) return;
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) alert(error.message);
    setNews(await fetchNews());
  }

  const input = "w-full rounded border border-slate-300 px-3 py-2";

  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 text-xl font-bold">Thông báo</h1>
      <form onSubmit={add} className="mb-6 space-y-2">
        <input className={input} placeholder="Tiêu đề" value={title}
          onChange={(e) => setTitle(e.target.value)} required />
        <textarea className={input} rows={4} placeholder="Nội dung" value={content}
          onChange={(e) => setContent(e.target.value)} />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Đăng</button>
      </form>
      {news.map((n) => (
        <article key={n.id} className="mb-3 bg-white p-4 shadow">
          <h2 className="font-semibold">{n.title}</h2>
          <p className="whitespace-pre-line text-sm">{n.content}</p>
          <button onClick={() => remove(n.id)} className="mt-2 text-sm text-red-600">
            Xoá
          </button>
        </article>
      ))}
    </div>
  );
}