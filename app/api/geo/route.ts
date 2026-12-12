// app/api/geo/route.ts — city search proxied from Hebcal/GeoNames
import type { NextRequest } from "next/server";

interface GeoResult {
  id: number;
  name: string;
  tzid: string;
  flag?: string;
}

interface HebcalGeoItem {
  id?: unknown;
  value?: unknown;
  timezone?: unknown;
  flag?: unknown;
}

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (query.length < 2) return Response.json({ results: [] });

  try {
    const url = new URL("https://www.hebcal.com/complete");
    url.searchParams.set("q", query);
    url.searchParams.set("g", "on");

    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) {
      return Response.json({ error: "search_failed" }, { status: 502 });
    }

    const data: unknown = await res.json();
    if (!Array.isArray(data)) return Response.json({ results: [] });

    const results: GeoResult[] = [];

    for (const entry of data) {
      if (results.length >= 12) break;
      if (!entry || typeof entry !== "object") continue;

      const item = entry as HebcalGeoItem;
      if (
        typeof item.id !== "number" ||
        !Number.isSafeInteger(item.id) ||
        item.id <= 0 ||
        typeof item.value !== "string" ||
        item.value.length === 0 ||
        typeof item.timezone !== "string" ||
        item.timezone.length === 0
      ) {
        continue;
      }

      results.push({
        id: item.id,
        name: item.value.slice(0, 120),
        tzid: item.timezone.slice(0, 64),
        flag: typeof item.flag === "string" ? item.flag.slice(0, 8) : undefined,
      });
    }

    return Response.json({ results });
  } catch {
    return Response.json({ error: "search_failed" }, { status: 502 });
  }
}
