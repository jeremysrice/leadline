"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/leads", label: "Leads" },
  { href: "/about", label: "About" },
];

// "/" only matches itself; other links also match their sub-pages,
// so /leads/123 keeps "Leads" active.
function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Also used as the Suspense fallback (pathname = null, nothing active).
export function NavLinks({ pathname }: { pathname: string | null }) {
  return links.map(({ href, label }) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        className={active ? "active" : undefined}
        aria-current={active ? "page" : undefined}
      >
        {label}
      </Link>
    );
  });
}

export default function Nav() {
  return <NavLinks pathname={usePathname()} />;
}
