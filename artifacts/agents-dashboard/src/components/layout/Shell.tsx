import React from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, ActivitySquare, ClipboardList, TerminalSquare, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { roleLabel, useSession } from "@/lib/session";
import { logout } from "@/lib/auth";

interface ShellProps {
  children: React.ReactNode;
}

export function Shell({ children }: ShellProps) {
  const [location, navigate] = useLocation();
  const session = useSession();

  const handleLogout = async () => {
    await logout();
    navigate("/landing");
  };

  const navItems = [
    { href: "/", label: "Visão Geral", icon: LayoutDashboard },
    { href: "/agents", label: "Agentes", icon: Users },
    { href: "/runs", label: "Execuções", icon: ActivitySquare },
    { href: "/test-records", label: "Registros de Teste", icon: ClipboardList },
  ];

  return (
    <div className="flex min-h-[100dvh] w-full flex-col lg:flex-row bg-background">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 flex-shrink-0 border-r border-border bg-card shadow-sm flex flex-col z-10 sticky top-0 lg:h-[100dvh]">
        <div className="p-6 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow">
            <TerminalSquare size={18} strokeWidth={2.5} />
          </div>
          <span className="font-bold tracking-tight text-lg">Nexus<span className="text-primary">Control</span></span>
        </div>
        
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2 mt-4">Principal</div>
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="block">
                <div
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon size={18} />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 mt-auto border-t border-border">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-bold text-xs shrink-0">
              {(session?.user?.name?.[0] ?? "?").toUpperCase()}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-medium leading-none truncate">
                {session?.user?.name || "—"}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {roleLabel(session?.role)}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Sair"
              className="p-2 rounded-md text-muted-foreground hover:text-destructive-foreground hover:bg-destructive/20 transition-colors shrink-0"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 flex-shrink-0 border-b border-border bg-card/50 backdrop-blur-sm flex items-center px-6 sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-mono bg-muted px-2 py-1 rounded text-xs">Sistema Online</span>
            <span className="h-2 w-2 rounded-full bg-success animate-pulse shadow-[0_0_8px_hsl(var(--success))]"></span>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="mx-auto max-w-6xl">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
