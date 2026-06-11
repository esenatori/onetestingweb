"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  PlayCircle,
  BarChart3,
  Settings,
  LogOut,
  ChevronDown,
  Zap,
} from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/projects", icon: FolderOpen, label: "Projects" },
  { href: "/executions", icon: PlayCircle, label: "Executions" },
  { href: "/metrics", icon: BarChart3, label: "Metrics" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

interface SidebarProps {
  orgName: string;
  userName: string;
}

export function Sidebar({ orgName, userName }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex flex-col w-[var(--sidebar-width)] min-h-screen border-r bg-card px-3 py-4">
      {/* Logo */}
      <div className="flex items-center gap-2 px-3 mb-6">
        <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center">
          <Zap className="w-4 h-4 text-primary-foreground" />
        </div>
        <span className="font-bold text-sm">OnTesting</span>
      </div>

      {/* Org selector (simplified) */}
      <button className="flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent mb-4 w-full text-left">
        <div className="w-5 h-5 bg-primary/10 rounded text-primary text-[10px] flex items-center justify-center font-bold">
          {orgName[0]?.toUpperCase()}
        </div>
        <span className="truncate flex-1 font-medium">{orgName}</span>
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
      </button>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                active
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="border-t pt-3 mt-2">
        <div className="flex items-center gap-2.5 px-3 py-2">
          <div className="w-7 h-7 bg-muted rounded-full flex items-center justify-center text-xs font-bold">
            {userName[0]?.toUpperCase()}
          </div>
          <span className="text-sm truncate flex-1">{userName}</span>
          <button
            onClick={() => signOut()}
            className="text-muted-foreground hover:text-foreground"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
