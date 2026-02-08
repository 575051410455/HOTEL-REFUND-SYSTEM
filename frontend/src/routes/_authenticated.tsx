import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { userQueryOptions } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/components/theme-provider";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "@/components/app-header";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context }) => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      throw redirect({ to: "/" });
    }

    try {
      await context.queryClient.ensureQueryData(userQueryOptions);
    } catch {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      throw redirect({ to: "/" });
    }
  },
  component: AuthenticationLayout,
});

function AuthenticationLayout() {
  return (
    <AuthProvider>
      <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset>
            <AppHeader />
            <Outlet />
          </SidebarInset>
        </SidebarProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}