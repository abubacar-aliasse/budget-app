import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart2,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  ShoppingBasket,
  Sun,
  User,
  Wallet
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import type { Profile } from "../types";

type NavItem = { to: string; label: string; icon: ReactNode };

const navItems: NavItem[] = [
  { to: "/", label: "Dashboard", icon: <BarChart2 size={18} /> },
  { to: "/expenses", label: "Despesas", icon: <Layers size={18} /> },
  { to: "/categories", label: "Categorias", icon: <ListChecks size={18} /> },
  { to: "/budget", label: "Orcamento", icon: <Wallet size={18} /> },
  { to: "/shopping", label: "Lista de Compras", icon: <ShoppingBasket size={18} /> },
  { to: "/profile", label: "Perfil", icon: <User size={18} /> }
];

export default function Layout() {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!user) return;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (!active) return;
      if (error) {
        console.error("Erro ao carregar perfil", error.message);
        return;
      }
      setProfile(data as Profile);
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="app-shell">
      <div className="flex">
        <aside className="hidden md:flex w-64 h-screen sticky top-0 app-sidebar flex-col">
          <div className="p-4 font-semibold text-lg">Budget App</div>
          <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    "flex items-center gap-2 px-3 py-2 rounded-md app-nav-link",
                    isActive ? "app-nav-link-active" : ""
                  ].join(" ")
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="px-3 py-4 mt-auto">
            <div className="flex items-center gap-3">
              <Avatar name={profile?.full_name || user?.email || "Usuario"} url={profile?.avatar_url} />
              <div className="flex-1">
                <div className="text-sm font-medium">{profile?.full_name || "Sem nome"}</div>
                <div className="text-xs app-muted truncate">{user?.email}</div>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                className="flex-1 app-outline-btn rounded-md py-2 text-sm"
                onClick={toggleTheme}
              >
                {theme === "dark" ? <Sun size={16} className="inline mr-1" /> : <Moon size={16} className="inline mr-1" />}
                Tema
              </button>
              <button
                className="flex-1 app-outline-btn rounded-md py-2 text-sm"
                onClick={signOut}
              >
                <LogOut size={16} className="inline mr-1" /> Sair
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 min-h-screen flex flex-col min-w-0">
          <header className="md:hidden flex items-center justify-between px-4 py-3 app-header sticky top-0 z-20">
            <button onClick={() => setMenuOpen((v) => !v)} className="p-2 rounded app-outline-btn">
              <Menu size={20} />
            </button>
            <Link to="/" className="font-semibold">Budget App</Link>
            <button onClick={toggleTheme} className="p-2 rounded app-outline-btn">
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {menuOpen && (
              <div className="absolute left-0 right-0 top-full z-30 max-h-[calc(100svh-4rem)] overflow-y-auto app-surface shadow">
                <nav className="flex flex-col">
                  {navItems.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        [
                          "flex items-center gap-2 px-4 py-3 app-nav-link",
                          isActive ? "app-nav-link-active" : ""
                        ].join(" ")
                      }
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                  <button className="flex items-center gap-2 px-4 py-3 text-left app-nav-link" onClick={signOut}>
                    <LogOut size={18} /> Sair
                  </button>
                </nav>
              </div>
            )}
          </header>

          <main className="flex-1 p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

function Avatar({ name, url }: { name: string; url?: string | null }) {
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className="w-10 h-10 rounded-full object-cover border"
        style={{ borderColor: "var(--app-border)" }}
      />
    );
  }
  const initials = name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="w-10 h-10 rounded-full app-surface shadow-none flex items-center justify-center text-sm font-semibold">
      {initials || "?"}
    </div>
  );
}
