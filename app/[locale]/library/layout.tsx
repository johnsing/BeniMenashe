import type { ReactNode } from "react";

export default function LibraryLayout({ children }: { children: ReactNode }) {
  return (
    <main className="library-shell">
      <div className="lib-page">{children}</div>
    </main>
  );
}
