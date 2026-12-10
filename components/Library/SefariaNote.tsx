import { FiExternalLink } from "react-icons/fi";
import type { SefariaText } from "@/lib/sefaria";

export default function SefariaNote({
  text,
  href,
}: {
  text: SefariaText;
  href: string;
}) {
  return (
    <>
      <span dir="auto">
        Text from{" "}
        <a href={href} target="_blank" rel="noopener noreferrer">
          Sefaria
          <FiExternalLink aria-hidden="true" />
        </a>
      </span>
      <span dir="auto">
        Hebrew: {text.heVersionTitle}
        {text.heLicense ? ` (${text.heLicense})` : ""}
      </span>
      <span dir="auto">
        English: {text.versionTitle}
        {text.license ? ` (${text.license})` : ""}
      </span>
    </>
  );
}
