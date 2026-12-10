import "./global.css";

import React, { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LoginGate } from "@/components/auth/LoginGate";
import { ChatButton } from "@/components/chat/ChatButton";

const Index = lazy(() => import("./pages/Index"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const News = lazy(() => import("./pages/News"));
const Quiz = lazy(() => import("./pages/Quiz"));
const Learning = lazy(() => import("./pages/Learning"));
const CourseDetail = lazy(() => import("./pages/CourseDetail"));
const CourseEnrolled = lazy(() => import("./pages/CourseEnrolled"));
const Threats = lazy(() => import("./pages/Threats"));
const ThreatDetail = lazy(() => import("./pages/ThreatDetail"));
const SecurityLabs = lazy(() => import("./pages/SecurityLabs"));
const VerifyCertificate = lazy(() => import("./pages/VerifyCertificate"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function PageFallback() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
        <p className="text-xs text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <PageFallback />;
  }

  return (
    <>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify" element={<VerifyCertificate />} />
          <Route path="/verify/:credentialId" element={<VerifyCertificate />} />

          {/* Protected routes */}
          {user ? (
            <>
              <Route path="/" element={<Index />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/learning" element={<Learning />} />
              <Route path="/learning/:courseId" element={<CourseDetail />} />
              <Route
                path="/learning/:courseId/enrolled"
                element={<CourseEnrolled />}
              />
              <Route path="/threats" element={<Threats />} />
              <Route path="/threats/:threatId" element={<ThreatDetail />} />
              <Route path="/quiz" element={<Quiz />} />
              <Route path="/labs" element={<SecurityLabs />} />
              <Route path="/news" element={<News />} />
              <Route path="*" element={<NotFound />} />
            </>
          ) : (
            <Route path="*" element={<LoginGate />} />
          )}
        </Routes>
      </Suspense>
      {user && <ChatButton />}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <AppContent />
          </TooltipProvider>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
