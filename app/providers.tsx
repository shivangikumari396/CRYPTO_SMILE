'use client';

import { PrivyProvider } from '@privy-io/react-auth';
import { Suspense } from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-yellow-100">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Loading...</h1>
          <p className="text-lg">Please wait while we load the application.</p>
        </div>
      </div>
    }>
      <PrivyProvider
        appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID!}
        config={{
          loginMethods: ['email', 'wallet'],
          appearance: {
            theme: 'light',
            accentColor: '#000000',
            showWalletLoginFirst: true,
          },
        }}
      >
        {children}
      </PrivyProvider>
    </Suspense>
  );
}