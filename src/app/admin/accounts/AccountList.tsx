"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Account = {
  id: string; full_name: string; student_code: string | null; role: string;
  created_at: string; last_sign_in_at: string | null; locked: boolean;
};

const statusOf = (a: Account) =>
  a.locked ? "Đã khoá" : a.last_sign_in_at ? "Đã sử dụng" : "Chưa sử dụng";

const date = (v: string | null) => (v ? new Date(v).toLocaleString("vi-VN") : "-");

async function fetchAccounts() {
  const { data, error } = await supabase.rpc("admin_list_accounts");
  if (error) alert(error.message);
  return (data ?? []) as Account[];
}

export default function AccountList({ refresh }: { refresh: boolean }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [role, setRole] = useState("student");
  const [status, setStatus] = useState("");
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    fetchAccounts().then(setAccounts);
  }, [refresh]);

  const ofRole = accounts.filter((a) => a.role === role);
  const shown = ofRole.filter((a) =>
    (!status || statusOf(a) === status) &&
    `${a.student_code} ${a.full_name}`.toLowerCase().includes(keyword.toLowerCase())
  );

  async function toggle(a: Account) {
    if (!confirm((a.locked ? "Mở khoá " : "Khoá ") + a.full_name + "?")) return;
    const { error } = await supabase.rpc("admin_set_locked", { uid: a.id, is_locked: !a.locked });
    if (error) alert(error.message);
    setAccounts(await fetchAccounts());
  }

  async function remove(a: Account) {
    if (!confirm(`Xoá tài khoản ${a.full_name} (${a.student_code})?\nĐề tài, báo cáo và điểm của sinh viên này cũng bị xoá, không khôi phục được.`)) return;
    const { error } = await supabase.rpc("admin_delete_user", { uid: a.id });
    if (error) {
      alert(error.code === "23503"
        ? "Giảng viên này đang được phân công hoặc đã chấm điểm. Hãy dùng nút Khoá."
        : error.message);
    }
    setAccounts(await fetchAccounts());
  }

  function download() {
    const rows = [["STT", "Mã", "Họ tên", "Ngày cấp", "Đăng nhập cuối", "Trạng thái"],
      ...shown.map((a, i) => [String(i + 1), a.student_code ?? "", a.full_name,
        date(a.created_at), date(a.last_sign_in_at), statusOf(a)])];
    const csv = rows.map((r) => r.map((v) => {
      const s = /^\d{8,}$/.test(v) ? `="${v}"` : /^[=+\-@]/.test(v) ? "'" + v : v;
      return `"${s.replace(/"/g, '""')}"`;
    }).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "danh-sach-tai-khoan.csv";
    a.click();
  }

  const input = "rounded border border-slate-300 bg-white px-3 py-2";

  return (
    <section className="mt-10">
      <h2 className="mb-3 text-lg font-bold">Danh sách tài khoản đã cấp</h2>
      <p className="mb-3 text-sm">
        Tổng: <b>{ofRole.length}</b>
        {["Đã sử dụng", "Chưa sử dụng", "Đã khoá"].map((s) => (
          <span key={s}> · {s}: <b>{ofRole.filter((a) => statusOf(a) === s).length}</b></span>
        ))}
      </p>
      <div className="mb-3 flex flex-wrap gap-2">
        <select className={input} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="student">Sinh viên</option>
          <option value="teacher">Giảng viên</option>
          <option value="admin">Quản trị khoa</option>
        </select>
        <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Mọi trạng thái</option>
          <option>Đã sử dụng</option>
          <option>Chưa sử dụng</option>
          <option>Đã khoá</option>
        </select>
        <input className={input} placeholder="Tìm mã, họ tên" value={keyword}
          onChange={(e) => setKeyword(e.target.value)} />
        <button onClick={download} className="rounded bg-green-600 px-4 text-white">Xuất Excel</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full bg-white text-sm shadow">
          <thead>
            <tr className="border-b text-left">
              {["STT", "Mã", "Họ tên", "Ngày cấp", "Đăng nhập cuối", "Trạng thái", ""].map((h) => (
                <th key={h} className="p-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((a, i) => (
              <tr key={a.id} className="border-b">
                <td className="p-3">{i + 1}</td>
                <td className="p-3">{a.student_code}</td>
                <td className="p-3">{a.full_name}</td>
                <td className="p-3">{date(a.created_at)}</td>
                <td className="p-3">{date(a.last_sign_in_at)}</td>
                <td className="p-3">{statusOf(a)}</td>
                <td className="p-3">
                  {a.role !== "admin" && (
                    <button onClick={() => toggle(a)} className="text-blue-600">
                      {a.locked ? "Mở khoá" : "Khoá"}
                    </button>
                  )}
                  {a.role !== "admin" && (
                    <button onClick={() => remove(a)} className="ml-3 text-red-600">
                      Xoá
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
