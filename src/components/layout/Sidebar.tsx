import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Users,
  BarChart3,
  FileText,
  Bell,
  Truck,
  Map,
  ChevronLeft,
  ChevronRight,
  LogOut,
  UserCircle,
} from "lucide-react";

import { useApp } from '../../context/AppContext';
import { cn } from "../../lib/helpers";
import { ROLE_CONFIG } from "../../lib/constants";

const NAV_ITEMS = [
  {
    path: "/",
    icon: LayoutDashboard,
    label: "Dashboard",
    roles: [
      "admin",
      "manager",
      "agent",
      "accountant",
      "data_entry",
    ],
  },

  {
    path: "/shipments",
    icon: Package,
    label: "Shipments",
    roles: [
      "admin",
      "manager",
      "agent",
      "data_entry",
    ],
  },

  {
    path: "/agents",
    icon: Truck,
    label: "Agents",
    roles: ["admin", "manager"],
  },

  {
    path: "/tracking",
    icon: Map,
    label: "Live Map",
    roles: [
      "admin",
      "manager",
      "agent",
    ],
  },

  {
    path: "/invoices",
    icon: FileText,
    label: "Invoices",
    roles: [
      "admin",
      "accountant",
    ],
  },

  {
    path: "/reports",
    icon: BarChart3,
    label: "Reports",
    roles: [
      "admin",
      "manager",
    ],
  },

  {
    path: "/users",
    icon: Users,
    label: "Users",
    roles: ["admin"],
  },

  {
    path: "/profile",
    icon: UserCircle,
    label: "Profile",
    roles: [
      "admin",
      "manager",
      "agent",
      "accountant",
      "data_entry",
      "customer_service",
    ],
  },

  {
    path: "/notifications",
    icon: Bell,
    label: "Notifications",
    roles: [
      "admin",
      "manager",
      "agent",
      "accountant",
      "data_entry",
    ],
  },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  const location = useLocation();

  const {
    currentUser,
    unreadCount,
    signOut,
  } = useApp();

  const visibleItems = NAV_ITEMS.filter((item) =>
    currentUser
      ? item.roles.includes(currentUser.role)
      : false
  );

  return (
    <aside
      className={cn(
        "h-screen flex flex-col bg-slate-900 text-white transition-all duration-300 shrink-0 relative",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}

      <div
        className={cn(
          "flex items-center gap-3 px-4 py-5 border-b border-slate-800",
          collapsed && "justify-center px-2"
        )}
      >
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
          <Truck
            size={18}
            className="text-white"
          />
        </div>

        {!collapsed && (
          <div>
            <div className="font-bold text-base tracking-tight">
              SwiftShip
            </div>

            <div className="text-xs text-slate-400">
              Logistics Platform
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}

      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => {
          const active =
            location.pathname === item.path ||
            (item.path !== "/" &&
              location.pathname.startsWith(item.path));

          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all relative group",
                active
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <item.icon
                size={18}
                className="shrink-0"
              />

              {!collapsed && (
                <span>{item.label}</span>
              )}

              {item.path === "/notifications" &&
                unreadCount > 0 && (
                  <span
                    className={cn(
                      "ml-auto bg-rose-500 text-white text-xs font-bold rounded-full flex items-center justify-center",
                      collapsed
                        ? "absolute top-1 right-1 w-4 h-4 text-[10px]"
                        : "w-5 h-5"
                    )}
                  >
                    {unreadCount > 9
                      ? "9+"
                      : unreadCount}
                  </span>
                )}

              {collapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 rounded bg-slate-700 text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>
            {/* User */}

      {currentUser && (
        <div
          className={cn(
            "px-2 py-3 border-t border-slate-800",
            collapsed && "flex justify-center"
          )}
        >
          {!collapsed ? (
            <div className="space-y-1">

              <Link
                to="/profile"
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors"
              >

                {currentUser.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.full_name}
                    className="w-10 h-10 rounded-full object-cover border-2 border-slate-700"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                    {currentUser.full_name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white truncate">
                    {currentUser.full_name}
                  </div>

                  <div className="text-xs text-slate-400 capitalize">
                    {ROLE_CONFIG[currentUser.role].label}
                  </div>
                </div>

              </Link>

              <button
                onClick={signOut}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-rose-900/40 transition-colors text-sm"
              >
                <LogOut
                  size={16}
                  className="shrink-0"
                />

                <span>Sign Out</span>
              </button>

            </div>
          ) : (
            <Link
              to="/profile"
              title="Profile"
            >
              {currentUser.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.full_name}
                  className="w-10 h-10 rounded-full object-cover border border-slate-700"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                  {currentUser.full_name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
            </Link>
          )}
        </div>
      )}

      {/* Collapse Button */}

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-7 w-6 h-6 bg-slate-900 border border-slate-700 rounded-full flex items-center justify-center text-slate-400 hover:text-white transition-colors"
      >
        {collapsed ? (
          <ChevronRight size={12} />
        ) : (
          <ChevronLeft size={12} />
        )}
      </button>

    </aside>
  );
}