// app/[locale]/calendar/page.tsx — Zmanim Train timetable
import type { Metadata } from "next";
import ZmanimTrainApp from "@/components/Zmanim/ZmanimTrainApp";
import "@/styles/zmanim-board.css";

export const metadata: Metadata = {
  title: "Zmanim Train",
  description: "Today's prayer times as a live transit board.",
};

export default function CalendarPage() {
  return <ZmanimTrainApp />;
}
