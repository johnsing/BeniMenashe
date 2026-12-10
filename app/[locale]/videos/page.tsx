// app/[locale]/videos/page.tsx — Torah & holiday teachings
import type { Metadata } from "next";
import VideoGallery from "@/components/VideoGallery";
import "@/styles/videos.css";

export const metadata: Metadata = {
  title: "Videos",
  description:
    "Torah and holiday teachings — privacy-enhanced video lessons via youtube-nocookie.com.",
};

export default function VideosPage() {
  return <VideoGallery />;
}
