import { createRouter, createRoute, createRootRoute, redirect, Outlet } from '@tanstack/react-router';
import { rootRoute } from './routes/__root';
import { loginRoute } from './routes/login';
import { dashboardRoute } from './routes/_dashboard';
import { dashboardIndexRoute } from './routes/_dashboard.index';
import { myRequestsRoute } from './routes/_dashboard.my-requests';
import { approvalsRoute } from './routes/_dashboard.approvals';
import { paymentsRoute } from './routes/_dashboard.payments';

const routeTree = rootRoute.addChildren([
  loginRoute,
  dashboardRoute.addChildren([
    dashboardIndexRoute,
    myRequestsRoute,
    approvalsRoute,
    paymentsRoute,
  ]),
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
