import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { avatarHue } from "@/lib/format";

export default function TagChip({
  tag,
  count,
}: {
  tag: string;
  count?: number;
}) {
  return (
    <Link
      href={`/tags/${tag}`}
      className="tag-chip"
      style={{ "--tag-hue": avatarHue(tag) } as CSSProperties}
    >
      #{tag}
      {typeof count === "number" && (
        <span className="tag-chip-count">{count}</span>
      )}
    </Link>
  );
}
