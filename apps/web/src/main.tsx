import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ActiveMemberProvider } from './hooks/useActiveMember';
import './index.css';
import { queryClient } from './lib/queryClient';
import { router } from './routes/router';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ActiveMemberProvider>
        <RouterProvider router={router} />
      </ActiveMemberProvider>
    </QueryClientProvider>
  </StrictMode>,
);
