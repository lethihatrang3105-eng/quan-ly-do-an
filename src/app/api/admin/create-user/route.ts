import { createClient } from "@supabase/supabase-js";

function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return fail("Chưa đăng nhập", 401);

  // Kiểm tra người gọi có phải admin không
  const caller = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user } } = await caller.auth.getUser(token);
  if (!user) return fail("Phiên đăng nhập hết hạn", 401);
  const { data: me } = await caller.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "admin") return fail("Không có quyền", 403);

  const { code, fullName, password, role } = await request.json();
  if (!/^[a-zA-Z0-9]+$/.test(code ?? "")) return fail("Mã không hợp lệ");
  if (!fullName) return fail("Thiếu họ tên");
  if (!password || password.length < 6) return fail("Mật khẩu quá ngắn");

  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return fail("Máy chủ chưa có khoá bí mật", 500);
  const admin = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.admin.createUser({
    email: `${code.toLowerCase()}@sv.dhhp.edu.vn`,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, student_code: code },
  });
  if (error) return fail(error.message);

  if (role === "teacher") {
    const { error: roleError } = await caller
      .from("profiles").update({ role: "teacher" }).eq("id", data.user.id);
    if (roleError) return fail(roleError.message);
  }
  return Response.json({ ok: true });
}
