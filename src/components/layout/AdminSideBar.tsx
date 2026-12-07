// src/components/layout/AdminSidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, FileText, House, LogOut, SwatchBook, type LucideIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { signOut } from "next-auth/react";

export type ShellUser = { name: string | null; email: string | null; image: string | null };

type Menu = {
  title: string;
  href: string;
  icon?: LucideIcon;
  children?: { title: string; href: string }[];
};

const items: Menu[] = [
  {
    title: "内容",
    href: "/admin/posts",
    icon: FileText,
    children: [
      { title: "文章", href: "/admin/posts" },
      { title: "写文章", href: "/admin/posts/new" },
    ],
  },
  { title: "回前台", href: "/", icon: House },
];

export default function AdminSidebar({ user }: { user: ShellUser }) {
  const pathname = usePathname();
  const name = user.name ?? user.email ?? "管理员";

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  function isGroupActive(item: Menu) {
    return isActive(item.href) || Boolean(item.children?.some((child) => isActive(child.href)));
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="后台管理" render={<Link href="/admin/posts" />}>
              <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg">
                <SwatchBook className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">full-stack-project</span>
                <span className="truncate text-xs text-sidebar-foreground/70">后台管理</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {items.map((item) =>
              item.children ? (
                <Collapsible
                  // key 带上激活状态：从别的菜单跳进本组时重挂载，自动展开
                  key={`${item.href}-${isGroupActive(item)}`}
                  defaultOpen={isGroupActive(item)}
                  className="group/collapsible"
                  render={<SidebarMenuItem />}
                >
                  <CollapsibleTrigger
                    className="w-full"
                    render={
                      <SidebarMenuButton tooltip={item.title} isActive={isGroupActive(item)}>
                        {item.icon ? <item.icon /> : null}
                        <span>{item.title}</span>
                        <ChevronRight className="ml-auto size-4 shrink-0 transition-transform duration-200 group-data-[open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    }
                  />
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.children.map((child) => (
                        <SidebarMenuSubItem key={child.href}>
                          <SidebarMenuSubButton render={<Link href={child.href} />} isActive={isActive(child.href)}>
                            {child.title}
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </Collapsible>
              ) : (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    isActive={isActive(item.href)}
                    render={<Link href={item.href} />}
                  >
                    {item.icon ? <item.icon /> : null}
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ),
            )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-2 px-2 py-1.5">
              <Avatar className="size-8 shrink-0 rounded-lg">
                <AvatarImage src={user.image ?? undefined} alt={name} />
                <AvatarFallback className="rounded-lg">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-semibold">{name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                title="退出"
                className="group-data-[collapsible=icon]:hidden"
                onClick={() => signOut({ redirectTo: "/" })}
              >
                <LogOut />
              </Button>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
