import { isValidUnsubscribe } from "@/lib/email-unsubscribe";
import { createAdminClient } from "@/utils/supabase/admin";

export const runtime = "nodejs";

function htmlPage(status: number, title: string, content: string): Response {
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} | Openvid</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f9fafb;color:#111827;font-family:system-ui,sans-serif}
main{max-width:400px;margin:24px;padding:32px;background:#fff;border:1px solid #e5e7eb;border-radius:12px}
h1{margin:0 0 12px;font-size:22px;font-weight:500}
p{margin:0 0 24px;color:#4b5563;line-height:1.6}
button{width:100%;padding:12px 24px;border:0;border-radius:8px;background:#111827;color:#fff;font:inherit;cursor:pointer}
a{color:#4b5563}
</style>
</head>
<body><main><h1>${title}</h1>${content}</main></body>
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}

function getVerifiedUserId(request: Request): string | null {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const signature = searchParams.get("sig");
  return id && signature && isValidUnsubscribe(id, signature) ? id : null;
}

const invalidLink = () =>
  htmlPage(
    400,
    "This link is not valid",
    "<p>Please use the unsubscribe link from your most recent Openvid email.</p>",
  );

export async function GET(request: Request) {
  if (!getVerifiedUserId(request)) return invalidLink();

  return htmlPage(
    200,
    "Unsubscribe from Openvid emails?",
    `<p>You will stop receiving tips and product emails. Your account is not affected.</p>
<form method="post"><button type="submit">Unsubscribe</button></form>`,
  );
}

export async function POST(request: Request) {
  const userId = getVerifiedUserId(request);
  if (!userId) return invalidLink();

  const { error } = await createAdminClient()
    .from("user_profiles")
    .update({ email_opt_out: true })
    .eq("id", userId);

  if (error) {
    console.error("Error unsubscribing user:", error);
    return htmlPage(
      500,
      "Something went wrong",
      "<p>We could not unsubscribe you. Please try again in a few minutes.</p>",
    );
  }

  return htmlPage(
    200,
    "You are unsubscribed",
    `<p>You will no longer receive these emails.</p><a href="/" rel="noreferrer">Go to Openvid</a>`,
  );
}
