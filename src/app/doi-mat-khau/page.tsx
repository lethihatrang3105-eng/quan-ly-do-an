"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ChangePasswordPage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setLoggedIn(!!data.session);
      setReady(true);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setMessage("Hai mật khẩu không giống nhau");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setMessage(error.message);
      return;
    }
    setPassword("");
    setConfirmPassword("");
    setMessage("Đổi mật khẩu thành công");
  }

  const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2";

  if (!ready) return <p className="p-6">Đang tải...</p>;

  if (!loggedIn)
    return (
      <p className="p-6">
        Bạn chưa đăng nhập.{" "}
        <Link href="/login" className="text-blue-600 underline">
          Đăng nhập
        </Link>
      </p>
    );

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow text-slate-800"
      >
        <h1 className="text-xl font-bold text-blue-700">Đổi mật khẩu</h1>
        <input
          className={inputClass}
          type="password"
          placeholder="Mật khẩu mới (ít nhất 6 ký tự)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <input
          className={inputClass}
          type="password"
          placeholder="Nhập lại mật khẩu mới"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          minLength={6}
          required
        />
        {message && <p className="text-sm">{message}</p>}
        <button className="w-full rounded-lg bg-blue-600 py-2 text-white">
          Lưu mật khẩu
        </button>
        <Link href="/dashboard" className="block text-center text-sm text-blue-600">
          Về trang chính
        </Link>
      </form>
    </main>
  );
}