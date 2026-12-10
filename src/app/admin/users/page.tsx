"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type User = {
  id: string;
  full_name: string;
  student_code: string | null;
  role: string;
  major_id: number | null;
};
type Major = { id: number; name: string };

async function fetchUsers() {
  const { data } = await supabase.from("profiles").select("*").order("full_name");
  return (data ?? []) as User[];
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [myId, setMyId] = useState("");
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    fetchUsers().then(setUsers);
    supabase.from("majors").select("*").order("name")
      .then(({ data }) => setMajors(data ?? []));
    supabase.auth.getUser().then(({ data }) => setMyId(data.user?.id ?? ""));
  }, []);

  async function update(id: string, changes: Partial<User>) {
    const { error } = await supabase.from("profiles").update(changes).eq("id", id);
    if (error) alert(error.message);
    setUsers(await fetchUsers());
  }

  const k = keyword.toLowerCase();
  const shown = users.filter((u) =>
    `${u.full_name} ${u.student_code ?? ""}`.toLowerCase().includes(k)
  );

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Quản lý người dùng</h1>
      <input
        className="mb-4 w-full max-w-sm rounded border border-slate-300 px-3 py-2"
        placeholder="Tìm theo tên hoặc mã"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
      />
      <div className="overflow-x-auto">
        <table className="w-full bg-white text-sm shadow">
          <thead>
            <tr className="border-b text-left">
              <th className="p-3">Họ tên</th>
              <th className="p-3">Mã</th>
              <th className="p-3">Vai trò</th>
              <th className="p-3">Chuyên ngành</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((u) => (
              <tr key={u.id} className="border-b">
                <td className="p-3">{u.full_name}</td>
                <td className="p-3">{u.student_code}</td>
                <td className="p-3">
                  <select value={u.role} disabled={u.id === myId}
                    onChange={(e) => update(u.id, { role: e.target.value })}>
                    <option value="student">Sinh viên</option>
                    <option value="teacher">Giảng viên</option>
                    <option value="admin">Quản trị khoa</option>
                  </select>
                </td>
                <td className="p-3">
                  <select value={u.major_id ?? ""}
                    onChange={(e) => update(u.id, {
                      major_id: e.target.value ? Number(e.target.value) : null,
                    })}>
                    <option value="">-- Chưa chọn --</option>
                    {majors.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}