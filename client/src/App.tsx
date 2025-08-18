import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Router, Route, Switch } from "wouter";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { DerivFrontendDemo } from "./components/DerivFrontendDemo";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
<<<<<<< HEAD:src/App.tsx
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/symbols" element={<DerivFrontendDemo />} />
=======
      <Router>
        <Switch>
          <Route path="/" component={Index} />
>>>>>>> d46e3b19eedf97d24010cd452dc4e652c01ebb4a:client/src/App.tsx
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route component={NotFound} />
        </Switch>
      </Router>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
