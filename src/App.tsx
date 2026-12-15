import { RouterProvider } from 'react-router-dom';
import { router } from '@/app/router';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { DemoStateProvider } from '@/context/DemoStateContext';

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <DemoStateProvider>
          <RouterProvider router={router} />
        </DemoStateProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
