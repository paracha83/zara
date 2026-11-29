import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { isTauri } from '@tauri-apps/api/core';
import { OfflineBanner } from './components/ui/OfflineBanner';
import { ToastBanner } from './components/ui/ToastBanner';
import { AppRoutes } from './routes';

const AppRouter = isTauri() ? HashRouter : BrowserRouter;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppRouter>
        <OfflineBanner />
        <AppRoutes />
        <ToastBanner />
      </AppRouter>
    </QueryClientProvider>
  );
}
