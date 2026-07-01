import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Package, GraduationCap, Users, Settings, LogOut, Globe,
  Crown,
} from "lucide-react";
import favicon from "@assets/earn_stack_favicon_1782280308992.png";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();

  const navigation = [
    { name: "Products",    href: "/",           icon: Package      },
    { name: "Courses",     href: "/courses",     icon: GraduationCap },
    { name: "Community",   href: "/community",   icon: Users        },
    { name: "Websites",    href: "/websites",    icon: Globe        },
    { name: "Memberships", href: "/memberships", icon: Crown        },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location === "/";
    return location === href || location.startsWith(href + "/");
  };

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-sidebar-border bg-sidebar shrink-0">
        <div className="p-6 flex items-center gap-3">
          <img src={favicon} alt="EarnStack Logo" className="w-8 h-8 rounded" />
          <span className="font-bold text-lg tracking-tight">EarnStack</span>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link key={item.name} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                  }`}
                  data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <item.icon className={`w-5 h-5 ${active ? "text-primary" : "text-sidebar-foreground/50"}`} />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-1">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 cursor-pointer transition-colors">
            <Settings className="w-5 h-5 text-sidebar-foreground/50" />
            Settings
          </div>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 cursor-pointer transition-colors">
            <LogOut className="w-5 h-5 text-sidebar-foreground/50" />
            Logout
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <img src={favicon} alt="EarnStack Logo" className="w-8 h-8 rounded" />
            <span className="font-bold text-lg tracking-tight">EarnStack</span>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
