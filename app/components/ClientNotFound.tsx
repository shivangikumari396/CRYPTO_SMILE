'use client';

import { Suspense } from 'react';

const NotFoundContent = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-yellow-100">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">404 - Page Not Found</h1>
        <p className="text-lg mb-8">The page you are looking for does not exist.</p>
        <a href="/" className="text-blue-600 hover:text-blue-800">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default function ClientNotFound() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-yellow-100">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Loading...</h1>
          <p className="text-lg">Please wait while we load the page.</p>
        </div>
      </div>
    }>
      <NotFoundContent />
    </Suspense>
  );
} 