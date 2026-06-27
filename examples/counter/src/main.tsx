import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RexProvider } from '@pelagornis/rex-react';
import { App } from './App';
import { appStore } from './store';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RexProvider store={appStore}>
      <App />
    </RexProvider>
  </StrictMode>,
);
