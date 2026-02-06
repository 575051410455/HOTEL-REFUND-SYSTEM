import { createContext, useContext, useState, ReactNode } from 'react';

export type UserRole = 'user' | 'approver' | 'accountant' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  department_id: string;
  departmentName: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for testing
const MOCK_USERS: (User & { password: string })[] = [
  {
    id: '1',
    username: 'John Doe',
    email: 'user@company.com',
    password: 'user123',
    role: 'user',
    department_id: 'D001',
    departmentName: 'Sales',
  },
  {
    id: '2',
    username: 'Sarah Manager',
    email: 'approver@company.com',
    password: 'approver123',
    role: 'approver',
    department_id: 'D001',
    departmentName: 'Sales',
  },
  {
    id: '3',
    username: 'Mike Accountant',
    email: 'accountant@company.com',
    password: 'accountant123',
    role: 'accountant',
    department_id: 'D002',
    departmentName: 'Finance',
  },
  {
    id: '4',
    username: 'Admin User',
    email: 'admin@company.com',
    password: 'admin123',
    role: 'admin',
    department_id: 'D002',
    departmentName: 'Finance',
  },
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const login = (email: string, password: string): boolean => {
    const foundUser = MOCK_USERS.find(
      (u) => u.email === email && u.password === password
    );

    if (foundUser) {
      const { password: _, ...userWithoutPassword } = foundUser;
      setUser(userWithoutPassword);
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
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
