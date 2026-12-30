import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function updateSession(request: NextRequest) {
  /* If Supabase falls back to the bare Site URL on an auth redirect (for
     example because a redirect URL is not allow-listed yet), the code/token
     lands on `/`. Forward it to the callback route so the session is still
     exchanged instead of silently dropping the login. */
  const { pathname, searchParams } = request.nextUrl;
  if (
    pathname === "/" &&
    (searchParams.has("code") ||
      (searchParams.has("token_hash") && searchParams.has("type")) ||
      searchParams.has("error") ||
      searchParams.has("error_code") ||
      searchParams.has("error_description"))
  ) {
    const target = request.nextUrl.clone();
    target.pathname = "/auth/callback";
    if (!target.searchParams.has("next")) target.searchParams.set("next", "/account");
    const redirect = NextResponse.redirect(target);
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  }

  /* The callback route performs its own code/token exchange and sets the
     session directly on its redirect response; don't let a middleware token
     refresh race with it. The signup bridge is public and needs no session. */
  if (pathname === "/auth/callback" || pathname === "/api/auth/signup") {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: do not run code between createServerClient and supabase.auth.getUser()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return supabaseResponse;
}
