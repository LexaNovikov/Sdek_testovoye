import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

// В Node 26 встроенный localStorage без файла может затенять хранилище jsdom.
const browserStorage = (globalThis as unknown as { jsdom: { window: { localStorage: Storage } } })
  .jsdom.window.localStorage;
Object.defineProperty(window, 'localStorage', { configurable: true, value: browserStorage });

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);
