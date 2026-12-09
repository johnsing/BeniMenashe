import { Link } from "@/i18n/navigation";
import HebrewDate from "./HebrewDate";
import LocaleSwitcher from "./LocaleSwitcher";

export default function Header() {
  return (
    <header className="nav">
      <Link href="/" className="nav-brand">
        N-MENASHE
      </Link>
      <HebrewDate />
      <LocaleSwitcher />
    </header>
  );
}
