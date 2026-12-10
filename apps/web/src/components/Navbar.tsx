"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sparkles,
  ChevronDown,
  Crown,
  Bell,
  Coins,
  Menu,
  X,
  Camera,
  FileScan,
  CreditCard,
  FileText,
  FileImage,
  PenTool,
  Users,
  Image as ImageIcon,
  Briefcase,
  Megaphone,
  GraduationCap,
  Palette,
  Award,
  Calculator,
  CheckSquare,
  Crop,
  Link2,
  Shield,
  LogOut,
  Sun,
  Moon,
} from "lucide-react";
import { CATEGORY_GROUPS, TOOLS } from "@/lib/tools";
import { BrandLogo } from "@/components/BrandLogo";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  credits: number;
  plan: string;
}

const ICONS = {
  Camera,
  Sparkles,
  FileScan,
  CreditCard,
  FileText,
  FileImage,
  PenTool,
  Users,
  Image: ImageIcon,
  Briefcase,
  Megaphone,
  GraduationCap,
  Palette,
  Award,
  Calculator,
  CheckSquare,
  Crop,
  Link2,
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setDark(document.documentElement.classList.contains("dark"));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
    localStorage.setItem("itsebabd_theme", next ? "dark" : "light");
  };

  useEffect(() => {
    const id = setTimeout(() => {
      setMegaOpen(false);
      setMobileOpen(false);
    }, 0);
    return () => clearTimeout(id);
  }, [pathname]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      ref={navRef}
      className="no-print sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/">
          <BrandLogo />
        </Link>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link
            href="/"
            className={`text-sm font-semibold transition ${
              pathname === "/"
                ? "text-emerald-600"
                : "text-slate-700 hover:text-emerald-600"
            }`}
          >
            হোম
          </Link>

          <button
            type="button"
            onClick={() => setMegaOpen((o) => !o)}
            className={`inline-flex items-center gap-1 text-sm font-semibold transition ${
              megaOpen || pathname?.startsWith("/tools/")
                ? "text-emerald-600"
                : "text-slate-700 hover:text-emerald-600"
            }`}
          >
            <span>টুলস</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                megaOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <Link
            href="/pricing"
            className="text-sm font-semibold text-slate-700 transition hover:text-emerald-600"
          >
            প্যাকেজ কিনুন
          </Link>

          <Link
            href="/pricing"
            className="text-sm font-semibold text-slate-700 transition hover:text-emerald-600"
          >
            AI কয়েন কিনুন
          </Link>

          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 transition hover:text-amber-600"
          >
            <span>প্রিমিয়াম</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <Crown className="h-3 w-3" />
            </span>
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/pricing"
            className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 sm:inline-flex"
          >
            <Coins className="h-3.5 w-3.5 text-emerald-600" />
            <span>{user ? `${user.credits} Credits` : "10 Free Credits"}</span>
          </Link>

          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="hidden items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 sm:inline-flex"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          <Link
            href="/tools/todo-list"
            className="relative hidden rounded-full p-2 text-slate-600 hover:bg-slate-100 sm:inline-flex"
            title="Reminders"
          >
            <Bell className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100"
            title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle Light/Dark Mode"
          >
            {dark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
              title={`Signed in as ${user.email}`}
            >
              <span>{user.name.split(" ")[0]}</span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* 5-Column Mega Menu Dropdown */}
      {megaOpen && (
        <div className="absolute left-0 right-0 top-16 z-50 border-b border-slate-200 bg-white shadow-2xl">
          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
            <div className="grid gap-5 md:grid-cols-3 xl:grid-cols-5">
              {CATEGORY_GROUPS.map((group) => {
                const items = TOOLS.filter((t) => t.category === group.id);
                return (
                  <div key={group.id} className="space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          <span className="text-xs font-bold text-slate-900">
                            {group.bnTitle}
                          </span>
                        </div>
                        <p className="pl-3.5 text-[10px] text-slate-500">
                          {group.enTitle}
                        </p>
                      </div>
                      <span className="flex h-5 w-5 items-center justify-center rounded bg-white text-[11px] font-bold text-emerald-700 shadow-sm">
                        {items.length}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {items.map((tool) => {
                        const Icon = ICONS[tool.iconName];
                        return (
                          <Link
                            key={tool.id}
                            href={tool.href}
                            onClick={() => setMegaOpen(false)}
                            className="group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition hover:bg-emerald-50/60"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white text-emerald-600 group-hover:border-emerald-200">
                              {tool.iconImage ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={tool.iconImage}
                                  alt={tool.bnTitle}
                                  className="h-6 w-6 object-contain"
                                />
                              ) : (
                                <Icon className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-800 group-hover:text-emerald-700">
                                {tool.bnTitle}
                              </p>
                              <p className="truncate text-[10px] text-slate-500">
                                {tool.title}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="space-y-4">
            {CATEGORY_GROUPS.map((group) => {
              const items = TOOLS.filter((t) => t.category === group.id);
              return (
                <div key={group.id}>
                  <p className="mb-1.5 text-xs font-bold text-emerald-700">
                    {group.bnTitle} ({items.length})
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {items.map((tool) => (
                      <Link
                        key={tool.id}
                        href={tool.href}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800"
                      >
                        {tool.bnTitle}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
