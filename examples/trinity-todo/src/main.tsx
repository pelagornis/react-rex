import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RexProvider } from '@pelagornis/rex-react';
import { App } from './App';
import { todoStore } from './store';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RexProvider store={todoStore}>
      <App />
    </RexProvider>
  </StrictMode>,
);
