    // app/page.tsx
    import './utils/polyfills';
    import dynamicImport from 'next/dynamic';
    import { Suspense } from 'react';

    // Create a client-side only component with suspense disabled
    const ClientPage = dynamicImport(() => import('@/app/components/ClientPage'), {
      ssr: false,
      loading: () => (
        <div className="min-h-screen flex items-center justify-center bg-yellow-100">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Loading...</h1>
            <p className="text-lg">Please wait while we load the application.</p>
          </div>
        </div>
      ),
    });

    // Server component
    export default function Home() {
      // Check for required environment variables
      const requiredEnvVars = [
        'NEXT_PUBLIC_SUPABASE_URL',
        'NEXT_PUBLIC_SUPABASE_ANON_KEY',
        'NEXT_PUBLIC_PRIVY_APP_ID',
      ];

      const missingEnvVars = requiredEnvVars.filter(
        (envVar) => !process.env[envVar]
      );

      if (missingEnvVars.length > 0) {
        return (
          <div className="min-h-screen flex items-center justify-center bg-yellow-100">
            <div className="text-center">
              <h1 className="text-4xl font-bold mb-4">Configuration Error</h1>
              <p className="text-lg mb-4">Missing required environment variables:</p>
              <ul className="list-disc list-inside">
                {missingEnvVars.map((envVar) => (
                  <li key={envVar} className="text-red-600">{envVar}</li>
                ))}
              </ul>
            </div>
          </div>
        );
      }

      return (
        <div suppressHydrationWarning>
          <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-yellow-100">
              <div className="text-center">
                <h1 className="text-4xl font-bold mb-4">Loading...</h1>
                <p className="text-lg">Please wait while we load the application.</p>
              </div>
            </div>
          }>
            <ClientPage />
          </Suspense>
        </div>
      );
    }

    // Configure page options
    export const dynamic = 'force-dynamic';
    export const revalidate = 0;
    