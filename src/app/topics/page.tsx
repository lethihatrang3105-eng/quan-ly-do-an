"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Option = { id: number; name: string };
type Topic = {
  id: number;
  title: string;
  description: string | null;
  status: "pending" | "approved" | "rejected" | "completed";
  teacher_id: string | null;
  teacher_comment: string | null;
  teacher: { full_name: string } | null;
  batch: { name: string } | null;
  major: { name: string } | null;
};

const statusLabel = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Bị từ chối",
  completed: "Hoàn thành",
};

async function fetchTopics(userId: string) {
  const { data, error } = await supabase
    .from("topics")
    .select("*, teacher:profiles!topics_teacher_id_fkey(full_name), batch:batches(name), major:majors(name)")
    .eq("student_id", userId)
    .order("created_at", { ascending: false });
  if (error) alert(error.message);
  return (data ?? []) as Topic[];
}

export default function TopicsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [batches, setBatches] = useState<Option[]>([]);
  const [majors, setMajors] = useState<Option[]>([]);
  const [batchId, setBatchId] = useState("");
  const [majorId, setMajorId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      const { data: profile } = await supabase
        .from("profiles").select("role").eq("id", user.id).single();
      if (profile?.role !== "student") return router.replace("/dashboard");
      const b = await supabase.from("batches").select("id, name").eq("is_open", true);
      const m = await supabase.from("majors").select("id, name").order("name");
      setBatches(b.data ?? []);
      setMajors(m.data ?? []);
      setTopics(await fetchTopics(user.id));
      setUserId(user.id);
    }
    load();
  }, [router]);

  async function register(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("topics").insert({
      title: title.trim(),
      description: description.trim(),
      student_id: userId,
      batch_id: Number(batchId),
      major_id: Number(majorId),
    });
    if (error) {
      alert(error.code === "23505" ? "Bạn đã đăng ký đề tài trong đợt này" : error.message);
      return;
    }
    setTitle("");
    setDescription("");
    setTopics(await fetchTopics(userId));
  }

  async function cancel(id: number) {
    if (!confirm("Huỷ đề tài này?")) return;
    const { error } = await supabase.from("topics").delete().eq("id", id);
    if (error) alert(error.message);
    setTopics(await fetchTopics(userId));
  }

  if (!userId) return <p className="p-6">Đang tải...</p>;

  const input = "w-full rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-800">
      <div className="mx-auto max-w-2xl">
        <Link href="/dashboard" className="text-blue-600">← Trang chính</Link>
        <h1 className="my-4 text-xl font-bold">Đăng ký đề tài</h1>

        {batches.length === 0 ? (
          <p className="mb-6">Hiện chưa có đợt đồ án nào đang mở.</p>
        ) : (
          <form onSubmit={register} className="mb-8 space-y-3 rounded-xl bg-white p-4 shadow">
            <select className={input} value={batchId}
              onChange={(e) => setBatchId(e.target.value)} required>
              <option value="">-- Chọn đợt đồ án --</option>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select className={input} value={majorId}
              onChange={(e) => setMajorId(e.target.value)} required>
              <option value="">-- Chọn chuyên ngành --</option>
              {majors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <input className={input} placeholder="Tên đề tài" value={title}
              onChange={(e) => setTitle(e.target.value)} required />
            <textarea className={input} rows={4} placeholder="Mô tả đề tài"
              value={description} onChange={(e) => setDescription(e.target.value)} />
            <button className="rounded bg-blue-600 px-4 py-2 text-white">Đăng ký</button>
          </form>
        )}

        <h2 className="mb-3 font-bold">Đề tài của tôi</h2>
        {topics.length === 0 && <p>Bạn chưa đăng ký đề tài nào.</p>}
        {topics.map((t) => (
          <article key={t.id} className="mb-3 rounded-xl bg-white p-4 shadow">
            <h3 className="font-semibold">{t.title}</h3>
            <p className="text-sm">{t.batch?.name} · {t.major?.name}</p>
            <p className="whitespace-pre-line text-sm">{t.description}</p>
            <p className="text-sm">Trạng thái: <b>{statusLabel[t.status]}</b></p>
            <p className="text-sm">
              Giảng viên hướng dẫn: {t.teacher?.full_name ?? "Chưa phân công"}
            </p>
            {t.teacher_comment && <p className="text-sm">Nhận xét: {t.teacher_comment}</p>}
            {t.status === "pending" && !t.teacher_id && (
              <button onClick={() => cancel(t.id)} className="mt-2 text-sm text-red-600">
                Huỷ đăng ký
              </button>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
