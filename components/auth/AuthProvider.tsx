"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { PublicUser } from "@/lib/types";

const AuthContext = createContext<PublicUser | null>(null);
const AdminContext = createContext(false);

export function AuthProvider({
  user,
  isAdmin = false,
  children,
}: {
  user: PublicUser;
  isAdmin?: boolean;
  children: ReactNode;
}) {
  return (
    <AuthContext.Provider value={user}>
      <AdminContext.Provider value={isAdmin}>
        {children}
      </AdminContext.Provider>
    </AuthContext.Provider>
  );
}

export function useCurrentUser(): PublicUser | null {
  return useContext(AuthContext);
}

export function useIsAdmin(): boolean {
  return useContext(AdminContext);
}
