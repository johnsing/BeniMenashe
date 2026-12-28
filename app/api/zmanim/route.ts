// app/api/zmanim/route.ts — halachic times for a date and the visitor's city
import type { NextRequest } from "next/server";
import {
  CALENDAR_LOCATION_COOKIE,
  parseCalendarLocation,
} from "@/lib/calendarLocation";
import { getZmanim, isZmanimDate } from "@/lib/zmanim";

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date");
  if (!isZmanimDate(date)) {
    return Response.json({ error: "invalid_date" }, { status: 400 });
  }

  const location = parseCalendarLocation(
    request.cookies.get(CALENDAR_LOCATION_COOKIE)?.value,
  );
  const data = await getZmanim(date, location);

  if (!data) {
    return Response.json({ error: "zmanim_unavailable" }, { status: 502 });
  }

  return Response.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
