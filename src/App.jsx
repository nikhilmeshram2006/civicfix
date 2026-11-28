import { Toaster } from 'sonner';
import { Footer } from './components/common/Footer';
import { Navbar } from './components/common/Navbar';
import { AuthProvider } from './context/AuthContext';
import { AppRoutes } from './routes/AppRoutes';

export function App() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col bg-[#F5F5F7] text-[#172033]">
        <Navbar />
        <main className="flex-1">
          <AppRoutes />
        </main>
        <Footer />
        <Toaster position="bottom-right" richColors closeButton />
      </div>
    </AuthProvider>
  );
}

export default App;
