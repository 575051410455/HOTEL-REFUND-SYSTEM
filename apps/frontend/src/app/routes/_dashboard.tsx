import { createRoute, redirect, Outlet, useNavigate, useLocation } from '@tanstack/react-router';
import { rootRoute } from './__root';
import { useAuth } from '../contexts/auth-context';
import { ThemeToggle } from '../components/theme-toggle';
import { Button } from '../components/ui/button';
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  LogOut,
  Receipt,
} from 'lucide-react';

function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate({ to: '/login' });
  };

  const navItems = [
    {
      label: 'หน้าหลัก',
      icon: LayoutDashboard,
      path: '/dashboard' as const,
      roles: ['user', 'approver', 'accountant', 'admin'],
    },
    {
      label: 'คำขอของฉัน',
      icon: FileText,
      path: '/dashboard/my-requests' as const,
      roles: ['user', 'approver', 'accountant', 'admin'],
    },
    {
      label: 'รออนุมัติ',
      icon: CheckSquare,
      path: '/dashboard/approvals' as const,
      roles: ['approver', 'admin'],
    },
    {
      label: 'การจ่ายเงิน',
      icon: Receipt,
      path: '/dashboard/payments' as const,
      roles: ['accountant', 'admin'],
    },
  ];

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(user?.role || 'user')
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 dark:bg-blue-500 flex items-center justify-center">
              <Receipt className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-gray-900 dark:text-white">Expense Refund System</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">ระบบขอเบิกค่าใช้จ่าย</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.username}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {user?.role === 'user' && 'ผู้ใช้งาน'}
                {user?.role === 'approver' && 'ผู้อนุมัติ'}
                {user?.role === 'accountant' && 'เจ้าหน้าที่บัญชี'}
                {user?.role === 'admin' && 'ผู้ดูแลระบบ'}
                {' • '}{user?.departmentName}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              ออกจากระบบ
            </Button>
          </div>
        </div>

        <nav className="px-6 flex gap-1 border-t border-gray-100 dark:border-gray-700">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <button
                key={item.path}
                onClick={() => navigate({ to: item.path })}
                className={`
                  flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors
                  border-b-2 -mb-px
                  ${
                    isActive
                      ? 'border-blue-600 text-blue-600 dark:border-blue-500 dark:text-blue-400'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="p-6">
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  component: DashboardLayout,
  beforeLoad: () => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      throw redirect({ to: '/login' });
    }
  },
});
