import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/middleware";

// العربية بدون بادئة في الرابط (/f/x)، والإنجليزية تحت /en/... .
// الطلبات بدون بادئة تتحوّل داخلياً لـ /ar/... ، ورابط /ar/... يتحوّل لنفس الرابط بدون بادئة.
// وقبلها: تجديد جلسة الدخول (Supabase Auth) لمن عنده جلسة.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/ar" || pathname.startsWith("/ar/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const cookies = await refreshSession(request);
  // الكوكيز المجدّدة تصل للصفحة عبر ترويسات الطلب، وللمتصفح عبر الاستجابة
  const forward = { request: { headers: request.headers } };
  let response: NextResponse;
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    response = NextResponse.next(forward);
  } else {
    const url = request.nextUrl.clone();
    url.pathname = `/ar${pathname === "/" ? "" : pathname}`;
    response = NextResponse.rewrite(url, forward);
  }
  for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
  return response;
}

export const config = {
  // كل شي إلا الملفات الداخلية والـ API والملفات الثابتة
  matcher: [
    "/((?!_next|api|serwist|icons|apple-icon|icon\\.svg|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
