import type { ReactNode } from "react";
import type { Viewer } from "@/lib/auth";
import { getTags } from "@/lib/community";
import RightRail from "./RightRail";
import SideNav from "./SideNav";

export default function SocialShell({
  viewer,
  children,
  showRail = true,
}: {
  viewer: Viewer | null;
  children: ReactNode;
  showRail?: boolean;
}) {
  const tags = getTags(8);

  return (
    <div className={`social-shell${showRail ? "" : " social-shell-no-rail"}`}>
      <SideNav tags={tags} isAuth={Boolean(viewer)} />
      <div className="social-main">{children}</div>
      {showRail && <RightRail viewer={viewer} />}
    </div>
  );
}
