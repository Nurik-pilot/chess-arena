import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useGetMe, useCreateGuestSession, useLogin, useLogout, useRegister } from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react/src/generated/api.schemas";
import { useToast } from "@/hooks/use-toast";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  logout: () => void;
  createGuest: (username: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: user, isLoading, refetch } = useGetMe({
    query: {
      retry: false,
    },
  });
  
  const { mutateAsync: logoutMutate } = useLogout();
  const { mutateAsync: createGuestSession } = useCreateGuestSession();
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await logoutMutate();
      refetch();
    } catch (e) {
      toast({ title: "Error logging out", variant: "destructive" });
    }
  };

  const handleCreateGuest = async (username: string) => {
    try {
      await createGuestSession({ data: { username } });
      await refetch();
    } catch (e) {
      toast({ title: "Error creating guest session", variant: "destructive" });
      throw e;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        logout: handleLogout,
        createGuest: handleCreateGuest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
