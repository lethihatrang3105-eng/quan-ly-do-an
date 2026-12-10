"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function toEmail(code: string) {
  const value = code.trim().toLowerCase();
  // Tài khoản cũ đăng ký bằng email thật vẫn đăng nhập được
  return value.includes("@") ? value : `${value}@sv.dhhp.edu.vn`;
}

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const code = studentCode.trim();
    if (isRegister && !/^[a-zA-Z0-9]+$/.test(code)) {
      setMessage("Mã sinh viên chỉ gồm chữ không dấu và số");
      return;
    }

    setLoading(true);
    if (isRegister) {
      const { error } = await supabase.auth.signUp({
        email: toEmail(code),
        password,
        options: { data: { full_name: fullName, student_code: code } },
      });
      if (!error) router.push("/dashboard");
      else if (error.message === "User already registered")
        setMessage("Mã sinh viên này đã được đăng ký");
      else setMessage(error.message);
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: toEmail(code),
        password,
      });
      if (!error) router.push("/dashboard");
      else if (error.message === "Invalid login credentials")
        setMessage("Sai mã sinh viên hoặc mật khẩu");
      else setMessage(error.message);
    }
    setLoading(false);
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-800 outline-none focus:border-blue-500";

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow"
      >
        <img src="/logo.png" alt="Logo Đại học Hải Phòng" className="mx-auto h-20 w-auto" />
        <h1 className="text-xl font-bold text-blue-700">
          {isRegister ? "Đăng ký tài khoản sinh viên" : "Đăng nhập"}
        </h1>

        {isRegister && (
          <input
            className={inputClass}
            placeholder="Họ và tên"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        )}
        <input
          className={inputClass}
          placeholder="Mã sinh viên"
          value={studentCode}
          onChange={(e) => setStudentCode(e.target.value)}
          required
        />
        <input
          className={inputClass}
          type="password"
          placeholder="Mật khẩu (ít nhất 6 ký tự)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />

        {message && <p className="text-sm text-red-600">{message}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Đang xử lý..." : isRegister ? "Đăng ký" : "Đăng nhập"}
        </button>

        {!isRegister && (
          <p className="text-center text-xs text-slate-500">
            Quên mật khẩu? Liên hệ quản trị khoa.
          </p>
        )}

        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister);
            setMessage("");
          }}
          className="w-full text-sm text-blue-600 hover:underline"
        >
          {isRegister
            ? "Đã có tài khoản? Đăng nhập"
            : "Chưa có tài khoản? Đăng ký"}
        </button>
      </form>
    </main>
  );
}