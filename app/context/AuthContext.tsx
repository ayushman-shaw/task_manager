"use client";

import { createContext, useContext } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { setAccessToken } from "../lib/auth";

type Permissions = {
  [resource: string]: {
    [action: string]: boolean;
  };
};

type Role = {
  id: string;
  name: string;
};

type User = {
  id: string;
  email: string;
  roles: Role[];          // ✅ array (matches backend)
  permissions: Permissions; // ✅ top-level
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  hasPermission: (resource: string, action: string) => boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const queryClient = useQueryClient();

  const { data: user = null, isLoading: loading } = useQuery<User | null>({
    queryKey: ["authUser"],
    queryFn: async () => {
      try {
        // 🔥 refresh token
        const res = await api.post("/auth/refresh");
        setAccessToken(res.data.access_token);

        // 🔥 get user with permissions
        const me = await api.get("/auth/me");

        return me.data; // already has permissions
      } catch {
        return null;
      }
    },
    retry: false,
  });

  const setUser = (newUser: User | null) => {
    queryClient.setQueryData(["authUser"], newUser);
  };

  // ✅ FIXED: use top-level permissions
  const hasPermission = (resource: string, action: string) => {
    return user?.permissions?.[resource]?.[action] ?? false;
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("Wrap app in AuthProvider");
  return context;
};