import { StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import { AuthProvider } from './auth/AuthContext';
import { PrivacyPage } from './components/PrivacyPage';
import { ConsolePage } from './console/ConsolePage';
import { AccountPage } from './pages/AccountPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { registerServiceWorker } from './pwa';
import { routeFor } from './routes';

function page(): ReactNode {
  switch (routeFor(window.location.pathname)) {
    case 'privacy':
      return <PrivacyPage />;
    case 'howItWorks':
      return <HowItWorksPage />;
    case 'resources':
      return <ResourcesPage />;
    case 'account':
      return <AuthProvider><AccountPage /></AuthProvider>;
    case 'resetPassword':
      return <AuthProvider><ResetPasswordPage /></AuthProvider>;
    case 'console':
      return <AuthProvider><ConsolePage /></AuthProvider>;
    default:
      return <AuthProvider><App /></AuthProvider>;
  }
}

createRoot(document.getElementById('root')!).render(<StrictMode>{page()}</StrictMode>);
registerServiceWorker();
