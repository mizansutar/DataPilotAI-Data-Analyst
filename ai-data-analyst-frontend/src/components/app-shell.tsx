"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, Bot, ChevronLeft, ChevronRight, Database, Files, History,
  LayoutDashboard, Settings, Workflow, Sparkles, PanelLeftClose
} from "lucide-react";
import { useState } from "react";
import styles from "./app-shell.module.css";

const nav = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/assistant", label: "AI Assistant", icon: Bot },
  { href: "/sql", label: "SQL Analyst", icon: Database },
  { href: "/etl", label: "ETL Workspace", icon: Workflow },
  { href: "/datasets", label: "Datasets", icon: Files },
  { href: "/history", label: "Execution History", icon: History }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={`${styles.shell} ${collapsed ? styles.collapsed : ""}`}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.brandMark}><Sparkles size={20} /></div>
          {!collapsed && <div><strong>DataPilot</strong><span>AI DATA ANALYST</span></div>}
        </div>
        <div className={styles.navLabel}>{!collapsed && "WORKSPACE"}</div>
        <nav className={styles.nav}>
          {nav.map(item => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined}
              className={`${styles.navItem} ${active ? styles.active : ""}`}>
              <Icon size={18} /><span>{!collapsed && item.label}</span>{active && !collapsed && <i />}
            </Link>;
          })}
        </nav>
        <div className={styles.sidebarBottom}>
          <Link href="/settings" className={`${styles.navItem} ${pathname === "/settings" ? styles.active : ""}`} title={collapsed ? "Settings" : undefined}>
            <Settings size={18}/>{!collapsed && <span>Settings</span>}
          </Link>
          <div className={styles.collapse} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <ChevronRight size={17}/> : <><PanelLeftClose size={17}/><span>Collapse sidebar</span><ChevronLeft size={15}/></>}
          </div>
        </div>
      </aside>
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}><span>Workspace</span><b>/</b><strong>{nav.find(n => n.href === pathname)?.label || (pathname === "/settings" ? "Settings" : "Workspace")}</strong></div>
          <div className={styles.topRight}><div className={styles.live}><i/> Local environment</div><div className={styles.avatar}>DA</div></div>
        </header>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}
