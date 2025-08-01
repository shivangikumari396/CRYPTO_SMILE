'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';

const DynamicApp = dynamic(() => import('./App'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-yellow-100">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Loading...</h1>
        <p className="text-lg">Please wait while we load the application.</p>
      </div>
    </div>
  )
});

export default function ClientPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-yellow-100">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Loading...</h1>
          <p className="text-lg">Please wait while we load the application.</p>
        </div>
      </div>
    }>
      <DynamicApp />
    </Suspense>
  );
}
