import { Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import { Toaster } from "sonner";
import type { QueryClient } from '@tanstack/react-query';

interface RouterContext {
  queryClient: QueryClient;
}

function NotFound() {

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
      <p className="text-lg text-muted-foreground">Page not found</p>
      <Link to="/" className="text-primary underline underline-offset-4 hover:text-primary/80">
        Go back to home
      </Link>
    </div>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <>
      <Toaster position="top-right" />
      <Outlet />
    </>
  ),
  notFoundComponent: NotFound,
})
