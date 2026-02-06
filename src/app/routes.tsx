import { createBrowserRouter, Navigate } from 'react-router';
import Login from './pages/login';
import Dashboard from './pages/dashboard';
import DashboardHome from './pages/dashboard-home';
import MyRequests from './pages/my-requests';
import Approvals from './pages/approvals';
import Payments from './pages/payments';
import ProtectedRoute from './components/protected-route';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <DashboardHome />,
      },
      {
        path: 'my-requests',
        element: <MyRequests />,
      },
      {
        path: 'approvals',
        element: <Approvals />,
      },
      {
        path: 'payments',
        element: <Payments />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/login" replace />,
  },
]);
