import type { ReactNode } from "react";
import { getViewer } from "@/lib/auth";
import SocialShell from "@/components/Social/SocialShell";
import "@/styles/library.css";

export default async function LibraryLayout({
  children,
}: {
  children: ReactNode;
}) {
  const viewer = await getViewer();

  return (
    <SocialShell viewer={viewer}>
      <main className="lib-page">{children}</main>
    </SocialShell>
  );
}
