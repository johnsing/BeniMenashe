import type { NextRequest } from "next/server";
import {
  getQaViewCounts,
  qaViewerKey,
  recordQaView,
} from "@/lib/qa-views";

export const dynamic = "force-dynamic";

function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, {
    ...init,
    headers: {
      "Cache-Control": "no-store",
      ...(init?.headers ?? {}),
    },
  });
}

export async function GET(request: NextRequest) {
  const rawIds = request.nextUrl.searchParams.get("ids") ?? "";
  const ids = rawIds.split(",").filter(Boolean);

  return json({ counts: getQaViewCounts(ids) });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const questionId =
    body && typeof body === "object" && "questionId" in body
      ? (body as { questionId?: unknown }).questionId
      : null;

  if (typeof questionId !== "string" || !questionId.trim()) {
    return json({ error: "invalid_question" }, { status: 400 });
  }

  const viewerKey = await qaViewerKey(request);
  const count = recordQaView(questionId, viewerKey);

  if (count === 0) {
    return json({ error: "invalid_question" }, { status: 400 });
  }

  return json({ count });
}
