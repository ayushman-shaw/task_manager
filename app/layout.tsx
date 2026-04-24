"use client";

import "./globals.css";
import { AuthProvider } from "../app/context/AuthContext";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import Sidebar from "./(app)/components/Sidebar";

export default function RootLayout({ children }: any) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <html>
      <body>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <div>
              {children}
              </div>
              </AuthProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}