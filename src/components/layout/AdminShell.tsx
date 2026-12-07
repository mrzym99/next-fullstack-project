// src/components/layout/AdminShell.tsx
"use client";

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

import AdminSidebar, { type ShellUser } from "./AdminSideBar";
import ThemeToggle from "./ThemeToggle";

export default function AdminShell({ children, user }: { children: React.ReactNode; user: ShellUser }) {
  return (
    <SidebarProvider>
      <AdminSidebar user={user} />
      <SidebarInset className="h-svh overflow-hidden">
        <header className="flex h-12 shrink-0 items-center justify-between border-b px-3">
          <SidebarTrigger />
          <ThemeToggle />
        </header>
        <div className="flex-1 overflow-auto p-4 md:p-6">
          <div className="mx-auto w-full max-w-4xl">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
