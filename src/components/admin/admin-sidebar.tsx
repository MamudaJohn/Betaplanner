"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  CalendarIcon,
  ClockIcon,
  DocIcon,
  HomeIcon,
  KeyIcon,
  MailIcon,
  MenuIcon,
  PencilIcon,
  ShieldIcon,
  CloseIcon,
} from "@/components/icons";

type NavItem = { label: string; href: string; icon: (p: React.SVGProps<SVGSVGElement>) => React.ReactElement };

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: HomeIcon },
  { label: "Properties", href: "/admin/properties", icon: KeyIcon },
  { label: "Packages", href: "/admin/packages", icon: DocIcon },
  { label: "Enquiries", href: "/admin/enquiries", icon: MailIcon },
  { label: "Articles", href: "/admin/articles", icon: PencilIcon },
];

const ADMIN_ITEMS: NavItem[] = [
  { label: "Staff", href: "/admin/staff", icon: ShieldIcon},
  { label: "Media", href: "/admin/media", icon: DocIcon},
  { label: "Settings", href: "/admin/settings", icon: ShieldIcon },
  { label: "Audit log", href: "/admin/audit", icon: ClockIcon },
];

export function AdminSidebar({
  user,
  allowed,
  logoutAction,
}: {
  user: {
    name: string;
    email: string;
    role: string;
  };
  allowed: string[];
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // useEffect(() => {
  //   setOpen(false);
  // }, [pathname]);
  const [previousPath, setPreviousPath] = useState(pathname);

  if (pathname !== previousPath) {
    setPreviousPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const navList = (items: NavItem[]) => (
    <ul className="space-y-1">
      {items
        .filter((item) => allowed.includes(item.href))
        .map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive(item.href)
                ? "bg-white/10 text-white"
                : "text-white/65 hover:bg-white/5 hover:text-white",
            )}
          >
            <item.icon className="h-4 w-4 text-brass" />
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-card px-4 lg:hidden">
        <span className="font-serif text-lg font-semibold text-ink">Betaplanner Admin</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open admin menu"
          aria-expanded={open}
          className="grid h-10 w-10 place-items-center rounded-md text-ink hover:bg-stone-soft"
        >
          <MenuIcon className="h-6 w-6" />
        </button>
      </div>

      {open ? (
        <button
          type="button"
          aria-label="Close admin menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 cursor-default bg-ink/50 lg:hidden"
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-ink text-white transition-transform duration-200 lg:static lg:w-64 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center justify-between px-5 lg:h-16">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-brass font-serif text-base font-semibold text-ink">
              B
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-serif text-lg font-semibold text-white">Betaplanner</span>
              <span className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-white/50">
                Admin
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="grid h-9 w-9 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
          {navList(NAV_ITEMS)}
          {ADMIN_ITEMS.some(
            (item) => allowed.includes(item.href),
          ) ? (
            <>
              <p className="mb-2 mt-6 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/40">
                Administration
              </p>
              {navList(ADMIN_ITEMS)}
            </>
          ) : null}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-semibold text-white">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="truncate text-xs text-white/50">
                {user.role} · {user.email}
              </p>
            </div>
          </div>
          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-md border border-white/15 px-3 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              Sign out
            </button>
          </form>
          <Link
            href="/"
            className="mt-2 block text-center text-xs text-white/50 underline-offset-4 hover:text-white hover:underline"
          >
            View public site
          </Link>
        </div>
      </aside>
    </>
  );
}

export function AdminPageTitle({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-2xl font-medium text-ink sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export { CalendarIcon };
