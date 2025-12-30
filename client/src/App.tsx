import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import Overview from "@/pages/overview";
import Holdings from "@/pages/holdings";
import PublicMarkets from "@/pages/public-markets";
import PrivateInvestments from "@/pages/private-investments";
import StrategyChat from "@/pages/strategy-chat";
import SettingsPage from "@/pages/settings";
import HoldingDetail from "@/pages/holding-detail";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Overview} />
      <Route path="/holdings" component={Holdings} />
      <Route path="/public" component={PublicMarkets} />
      <Route path="/private" component={PrivateInvestments} />
      <Route path="/strategy" component={StrategyChat} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/holding/:id" component={HoldingDetail} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <SidebarInset className="flex flex-col flex-1 overflow-hidden">
              <Router />
            </SidebarInset>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
