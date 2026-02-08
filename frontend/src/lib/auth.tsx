import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';

import { useCurrentUser, useLogin, useLogout } from '@/hooks/use-auth-queries';

export type UserRole = 'user' | 'approver' | 'accountant' | 'admin';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  phone: string | null;
  avatar: string | null;
  isActive: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapUser(data: Record<string, any>): User {
  return {
    id: data.id,
    fullName: data.fullName || data.full_name || '',
    email: data.email,
    role: data.role as UserRole,
    departmentId: data.departmentId || data.department_id || null,
    phone: data.phone || null,
    avatar: data.avatar || null,
    isActive: data.isActive ?? true,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: meData, isLoading } = useCurrentUser();
  const loginMutation = useLogin();
  const logoutMutation = useLogout();

  const user = meData?.data ? mapUser(meData.data) : null;

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      await loginMutation.mutateAsync({ email, password });
      return true;
    } catch {
      return false;
    }
  };

  const logout = () => {
    logoutMutation.mutate();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
