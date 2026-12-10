"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import AccountList from "./AccountList";

type Result = { code: string; name: string; password: string; status: string };

function randomPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const numbers = crypto.getRandomValues(new Uint32Array(8));
  return Array.from(numbers, (n) => chars[n % chars.length]).join("");
}

export default function AccountsPage() {
  const [list, setList] = useState("");
  const [role, setRole] = useState("student");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    const done: Result[] = [];

    for (const line of list.split("\n").filter((l) => l.trim())) {
      const [first, ...rest] = line.split(/[\t,]/);
      const code = first.trim();
      const name = rest.join(" ").trim();
      const password = randomPassword();
      let status = "Đã tạo";
      try {
        const res = await fetch("/api/admin/create-user", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ code, fullName: name, password, role }),
        });
        if (!res.ok) status = (await res.json()).error;
      } catch {
        status = "Lỗi kết nối";
      }
      done.push({ code, name, password: status === "Đã tạo" ? password : "", status });
      setResults([...done]);
    }
    setLoading(false);
  }

  function download() {
    const rows = [["Mã", "Họ tên", "Mật khẩu", "Kết quả"],
      ...results.map((r) => [r.code, r.name, r.password, r.status])];
    const csv = rows.map((r) => r.map((v) => {
      const s = /^\d{8,}$/.test(v) ? `="${v}"` : /^[=+\-@]/.test(v) ? "'" + v : v;
      return `"${s.replace(/"/g, '""')}"`;
    }).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "tai-khoan.csv";
    a.click();
  }

  const input = "w-full rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Cấp tài khoản</h1>
      <form onSubmit={create} className="max-w-2xl space-y-3">
        <select className={input} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="student">Sinh viên</option>
          <option value="teacher">Giảng viên</option>
        </select>
        <textarea className={input} rows={8} required value={list}
          onChange={(e) => setList(e.target.value)}
          placeholder={"Mỗi người một dòng: mã, họ tên\nSV001, Nguyễn Văn A\nSV002, Trần Thị B"} />
        <button disabled={loading} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">
          {loading ? "Đang tạo..." : "Tạo tài khoản"}
        </button>
      </form>

      {results.length > 0 && (
        <div className="mt-6">
          <button onClick={download} disabled={loading}
            className="mb-3 rounded bg-green-600 px-4 py-2 text-white disabled:opacity-50">
            Tải danh sách mật khẩu
          </button>
          {results.map((r, i) => (
            <p key={i} className="border-b bg-white p-2 text-sm">
              {r.code} · {r.name} · <b>{r.password}</b> · {r.status}
            </p>
          ))}
        </div>
      )}
      <AccountList refresh={loading} />
    </div>
  );
}
