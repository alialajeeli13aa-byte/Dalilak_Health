import { getCurrentUser } from "@/lib/auth";

/**
 * من صاحب الجلسة؟ الصفحات العامة مخزّنة مسبقاً ولا تعرف المستخدم،
 * فرأس الصفحة يسأل هنا من المتصفح ليعرض اسمه ورابط لوحته بدل «دخول المنشآت».
 * لا يُرجع إلا الاسم ونوع اللوحة.
 */
export async function GET() {
  const user = await getCurrentUser();
  const body = user ? { name: user.fullName, admin: user.isSuperAdmin } : null;
  return Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
