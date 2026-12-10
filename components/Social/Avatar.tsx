import type { CSSProperties } from "react";
import { avatarHue, initials } from "@/lib/format";

export default function Avatar({
  name,
  username,
  size = 40,
  className,
}: {
  name: string;
  username: string;
  size?: number;
  className?: string;
}) {
  const hue = avatarHue(username);

  return (
    <span
      className={className ? `avatar ${className}` : "avatar"}
      style={
        {
          "--avatar-hue": hue,
          width: size,
          height: size,
          fontSize: Math.max(11, Math.round(size * 0.36)),
        } as CSSProperties
      }
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
