import { createContext, useContext, ReactNode } from 'react';
import { useCurrentUser, useLogin, useLogout } from '../hooks/use-auth-queries';
import type { UserResponse } from '@hotel-refund/shared';

export type UserRole = 'user' | 'approver' | 'accountant' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  department_id: string | null;
  departmentName: string | null;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapUser(data: UserResponse): User {
  return {
    id: data.id,
    username: data.username,
    email: data.email,
    role: data.role as UserRole,
    department_id: data.department_id,
    departmentName: data.department_name,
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
