import { auth } from "@/lib/auth";

async function handle(request: Request) {
  const path = new URL(request.url).pathname;
  if (!/^\/api\/auth\/(sign-up\/email|sign-in\/email|sign-out|verify-email|send-verification-email|request-password-reset|reset-password(?:\/[^/]+)?)$/.test(path))
    return new Response(null, { status: 404 });
  return auth.handler(request);
}

export { handle as GET, handle as POST };
