import { createRoot } from 'react-dom/client';
import {
  setAuthTokenGetter,
  setRequestHeadersGetter,
} from '@workspace/api-client-react';

import App from './App';
import { getSession } from './lib/session';

import './index.css';

// Every API call carries the logged-in identity sourced from the session:
// - a bearer access token for the JWT-authenticated routes, and
// - an x-user-id actor header for the session-based governance routes.
setAuthTokenGetter(() => getSession()?.accessToken ?? null);
setRequestHeadersGetter(() => {
  const session = getSession();
  return session ? { 'x-user-id': session.user.id } : null;
});

createRoot(document.getElementById('root')!).render(<App />);
