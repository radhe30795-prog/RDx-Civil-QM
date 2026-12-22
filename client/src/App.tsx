import { Route, Switch, useLocation } from "wouter";
import { ProGate } from "./components/ProGate";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { trpc, getTrpcClient } from "./lib/trpc";
import { AuthProvider, useAuth } from "./lib/auth";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailsPage from "./pages/ProjectDetailsPage";
import TestsPage from "./pages/TestsPage";
import EntryPage from "./pages/EntryPage";
import RegisterPage from "./pages/RegisterPage";
import ReportPage from "./pages/ReportPage";
import PlannerPage from "./pages/PlannerPage";
import QcrSheetsPage from "./pages/QcrSheetsPage";
import AbstractPage from "./pages/AbstractPage";
import CalculatorPage from "./pages/CalculatorPage";
import LoginPage from "./pages/LoginPage";
import UsersPage from "./pages/UsersPage";
import InspectionPage from "./pages/InspectionPage";
import PhotoSheetPage from "./pages/PhotoSheetPage";
import PrivacyPage from "./pages/PrivacyPage";
import { FlaskConical } from "lucide-react";

function Gate() {
  const { user, loading } = useAuth();
  const [loc] = useLocation();

  // Privacy policy is public — reachable without signing in (Play Store link).
  if (loc === "/privacy") {
    return (
      <div className="min-h-screen max-w-md mx-auto bg-slate-100 px-3 py-3">
        <PrivacyPage />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center max-w-md mx-auto bg-slate-100 gap-3">
        <FlaskConical size={36} className="text-[#142B4A] animate-pulse" />
        <p className="text-sm text-slate-500">Loading…</p>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/projects" component={ProjectsPage} />
        <Route path="/projects/:id">{(params) => <ProjectDetailsPage id={parseInt(params.id)} />}</Route>
        <Route path="/tests" component={TestsPage} />
        <Route path="/entry/:code">
          {(params) => <EntryPage code={params.code} />}
        </Route>
        <Route path="/register" component={RegisterPage} />
        <Route path="/planner">{() => <ProGate feature="Test Planner"><PlannerPage /></ProGate>}</Route>
        <Route path="/qcr-sheets">{() => <ProGate feature="QCR Sheets"><QcrSheetsPage /></ProGate>}</Route>
        <Route path="/abstract">{() => <ProGate feature="Abstract of Tests"><AbstractPage /></ProGate>}</Route>
        <Route path="/calculator">{() => <ProGate feature="Calculator and Consumption Statement"><CalculatorPage /></ProGate>}</Route>
        <Route path="/users" component={UsersPage} />
        <Route path="/inspection">{() => <ProGate feature="Inspection"><InspectionPage /></ProGate>}</Route>
        <Route path="/photos/:projectId">
          {(params) => <PhotoSheetPage projectId={params.projectId} />}
        </Route>
        <Route path="/report/:id">
          {(params) => <ReportPage id={params.id} />}
        </Route>
        <Route>
          <div className="text-center py-10 text-slate-500">Page not found</div>
        </Route>
      </Switch>
    </Layout>
  );
}

export default function App() {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
  }));
  const [trpcClient] = useState(() => getTrpcClient());

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </QueryClientProvider>
    </trpc.Provider>
  );
}
