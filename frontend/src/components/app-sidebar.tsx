import * as React from "react"
import { useLocation } from "@tanstack/react-router"
import {
  IconCheckbox,
  IconHelp,
  IconLayoutDashboard,
  IconPlus,
  IconReceipt,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react"

import { useAuth } from "@/lib/auth"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const allNavItems = [
  {
    title: "หน้าหลัก",
    url: "/dashboard",
    icon: IconLayoutDashboard,
    roles: ["user", "approver", "accountant", "admin"],
  },
  {
    title: "สร้างคำขอใหม่",
    url: "/request/new",
    icon: IconPlus,
    roles: ["user", "approver", "accountant", "admin"],
  },
  {
    title: "รออนุมัติ",
    url: "/dashboard/approvals",
    icon: IconCheckbox,
    roles: ["approver", "admin"],
  },
  {
    title: "การจ่ายเงิน",
    url: "/dashboard/payments",
    icon: IconReceipt,
    roles: ["accountant", "admin"],
  },
  {
    title: "จัดการผู้ใช้",
    url: "/admin/users",
    icon: IconUsers,
    roles: ["admin"],
  },
]

const navSecondaryItems = [
  {
    title: "Settings",
    url: "/settings",
    icon: IconSettings,
  },
  {
    title: "Get Help",
    url: "/help",
    icon: IconHelp,
  },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()

  const navMainItems = React.useMemo(() => {
    const role = user?.role || "user"
    return allNavItems
      .filter((item) => item.roles.includes(role))
      .map((item) => ({
        title: item.title,
        url: item.url,
        icon: item.icon,
        isActive: item.url === "/dashboard"
          ? pathname === "/dashboard"
          : pathname.startsWith(item.url),
      }))
  }, [user?.role, pathname])

  const userData = React.useMemo(() => ({
    name: user?.fullName || "User",
    email: user?.email || "",
    avatar: user?.avatar || "",
  }), [user])

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-2 py-6 px-4">
              <img src="/LogoGRM1.png" alt="Logo" />
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain items={navMainItems} />
        <NavSecondary items={navSecondaryItems} className="mt-auto" />
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={userData} onLogout={logout} />
      </SidebarFooter>
    </Sidebar>
  )
}
