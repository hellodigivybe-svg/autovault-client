import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { UserMenu } from "./UserMenu";
import { AdminScopeBanner } from "./AdminScopeBanner";

export default function AppLayout() {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-soft">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center gap-3 border-b border-border bg-card/60 backdrop-blur-sm px-4 sticky top-0 z-30">
            <SidebarTrigger />
            <div className="text-sm text-muted-foreground hidden sm:block">Manage your vehicles & documents</div>
            <div className="ml-auto">
              <UserMenu />
            </div>
          </header>
          <AdminScopeBanner />
          <main className="flex-1 p-4 md:p-8 animate-fade-up">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
