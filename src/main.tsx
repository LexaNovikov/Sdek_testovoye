import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { demoRegistrySource, jsonRegistrySource } from './data/registry';
import { confirmedCodeKey, demoConfirmedCodeKey } from './data/selection-storage';
import '@fontsource-variable/onest';
import './styles.css';

const demoMode = new URLSearchParams(window.location.search).get('demo') === 'unavailable';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App
      source={demoMode ? demoRegistrySource : jsonRegistrySource}
      storageKey={demoMode ? demoConfirmedCodeKey : confirmedCodeKey}
    />
  </React.StrictMode>,
);
