import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Dashboard } from "@/pages/Dashboard";
import { CreateProduct, EditProductPage } from "@/pages/CreateProduct";
import { ProductDetail } from "@/pages/ProductDetail";
import { CourseDashboard } from "@/pages/CourseDashboard";
import { CourseDetail } from "@/pages/CourseDetail";
import { EditCoursePage } from "@/pages/CourseWizard";
import { CommunityDashboard } from "@/pages/CommunityDashboard";
import { CommunityDetail } from "@/pages/CommunityDetail";
import { WebsiteDashboard } from "@/pages/WebsiteDashboard";
import { WebsiteDetail } from "@/pages/WebsiteDetail";
import { MembershipDashboard } from "@/pages/MembershipDashboard";
import { MembershipPlans, MembershipPlanDetail } from "@/pages/MembershipPlans";
import { MemberMembers } from "@/pages/MemberMembers";
import { MembershipAnalytics } from "@/pages/MembershipAnalytics";
import { DripContent } from "@/pages/DripContent";
import { MemberPortal } from "@/pages/MemberPortal";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />

      {/* Product routes */}
      <Route path="/products/:id/edit">
        {(params) => <EditProductPage id={params.id} />}
      </Route>
      <Route path="/products/:id">
        {(params) => <ProductDetail id={params.id} />}
      </Route>

      {/* Course routes */}
      <Route path="/courses" component={CourseDashboard} />
      <Route path="/courses/:id/edit">
        {(params) => <EditCoursePage id={params.id} />}
      </Route>
      <Route path="/courses/:id">
        {(params) => <CourseDetail id={params.id} />}
      </Route>

      {/* Community routes */}
      <Route path="/community" component={CommunityDashboard} />
      <Route path="/community/:id">
        {(params) => <CommunityDetail id={params.id} />}
      </Route>

      {/* Website routes */}
      <Route path="/websites" component={WebsiteDashboard} />
      <Route path="/websites/:id">
        {(params) => <WebsiteDetail id={params.id} />}
      </Route>

      {/* Membership routes */}
      <Route path="/memberships" component={MembershipDashboard} />
      <Route path="/memberships/plans" component={MembershipPlans} />
      <Route path="/memberships/plans/:id">
        {(params) => <MembershipPlanDetail id={params.id} />}
      </Route>
      <Route path="/memberships/members" component={MemberMembers} />
      <Route path="/memberships/analytics" component={MembershipAnalytics} />
      <Route path="/memberships/drip" component={DripContent} />
      <Route path="/memberships/portal" component={MemberPortal} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
