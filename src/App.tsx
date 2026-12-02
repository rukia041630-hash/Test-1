import { Navbar } from './components/Navbar';
import { RouterProvider, useRouter } from './router';
import { Landing } from './pages/Landing';
import { Dashboard } from './pages/Dashboard';
import { Builder } from './pages/Builder';
import { Pricing } from './pages/Pricing';

function Page() {
  const { route } = useRouter();

  switch (route) {
    case '/dashboard':
      return <Dashboard />;
    case '/builder':
      return <Builder />;
    case '/pricing':
      return <Pricing />;
    default:
      return <Landing />;
  }
}

export default function App() {
  return (
    <RouterProvider>
      <div className="min-h-screen bg-surface-950">
        <Navbar />
        <main className="animate-fade-in">
          <Page />
        </main>
      </div>
    </RouterProvider>
  );
}
