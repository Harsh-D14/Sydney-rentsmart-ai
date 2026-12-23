"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Info } from "lucide-react";
import DisplaySwitch from "@/components/DisplaySwitch";
import Logo from "@/components/Logo";

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/about", label: "About", icon: Info },
] as const;

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-page">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* RentSmart, by Harsh */}
        <Link href="/" className="flex items-center gap-2 text-primary">
          <Logo />
          <span className="text-base font-extrabold tracking-tight">RentSmart</span>
          <span className="hidden rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:inline-block">
            AI
          </span>
          <span className="text-sm text-slate-500">by</span>
          <Image
            src="/brand/harsh-eagle.svg"
            alt="Harsh"
            width={30}
            height={30}
            unoptimized
            className="mark-on-light"
          />
          <Image
            src="/brand/harsh-icon.svg"
            alt="Harsh"
            width={32}
            height={32}
            unoptimized
            className="mark-on-dark"
          />
        </Link>

        {/* Links */}
        <div className="flex items-center gap-1">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-slate-500 hover:bg-primary/10 hover:text-primary"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
          <DisplaySwitch />
        </div>
      </div>
    </nav>
  );
}
