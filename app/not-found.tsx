import './utils/polyfills';
import dynamicImport from 'next/dynamic';

// Create a client-side only component with suspense disabled
const ClientNotFound = dynamicImport(() => import('./components/ClientNotFound'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-yellow-100">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Loading...</h1>
        <p className="text-lg">Please wait while we load the page.</p>
      </div>
    </div>
  ),
});

// Server component
export default function NotFound() {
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
      <ClientNotFound />
    </div>
  );
}

// Configure page options
export const dynamic = 'force-dynamic'; 