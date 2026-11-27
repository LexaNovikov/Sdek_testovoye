import { useEffect, useState } from 'react';
import {
  confirmPoint,
  searchPoints,
  type PickupPoint,
  type Registry,
  type RegistrySource,
} from '../data/registry';
import {
  clearConfirmedCode,
  confirmedCodeKey,
  restoreConfirmedPoint,
  saveConfirmedCode,
} from '../data/selection-storage';

export type RegistryLoadState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; registry: Registry };

export function usePickupSelection(source: RegistrySource, storageKey = confirmedCodeKey) {
  const [load, setLoad] = useState<RegistryLoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [confirmedPoint, setConfirmedPoint] = useState<PickupPoint | null>(null);
  const [validationError, setValidationError] = useState('');
  const [storageWarning, setStorageWarning] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadRegistry() {
      setLoad({ status: 'loading' });
      setSelectedCode(null);
      setConfirmedPoint(null);
      setValidationError('');
      setStorageWarning('');

      try {
        const registry = await source.load(controller.signal);
        if (!active) return;

        const restored = restoreConfirmedPoint(registry, storageKey);
        setLoad({ status: 'ready', registry });
        setSelectedCode(restored?.code ?? null);
        setConfirmedPoint(restored);
        if (restored) setQuery('');
      } catch {
        if (active) setLoad({ status: 'error' });
      }
    }

    void loadRegistry();
    return () => {
      active = false;
      controller.abort();
    };
  }, [source, attempt, storageKey]);

  const points = load.status === 'ready' ? searchPoints(load.registry, query) : [];
  const selectedPoint = points.find((point) => point.code === selectedCode);
  const cities =
    load.status === 'ready' ? [...new Set(load.registry.points.map((point) => point.city))] : [];

  function cancelSelection() {
    setSelectedCode(null);
    setConfirmedPoint(null);
    setValidationError('');
  }

  function changeQuery(value: string) {
    setQuery(value);
    cancelSelection();
  }

  function selectPoint(code: string) {
    setSelectedCode(code);
    setConfirmedPoint(null);
    setValidationError('');
  }

  function confirmSelection() {
    if (load.status !== 'ready' || !selectedCode) return;

    try {
      const point = confirmPoint(load.registry, selectedCode);
      setConfirmedPoint(point);
      setValidationError('');
      const saved = saveConfirmedCode(point.code, storageKey);
      setStorageWarning(
        saved
          ? ''
          : 'Браузер не разрешил сохранить выбор. После перезагрузки выберите пункт снова.',
      );
    } catch (error) {
      setConfirmedPoint(null);
      setSelectedCode(null);
      setValidationError(error instanceof Error ? error.message : 'Не удалось подтвердить пункт');
    }
  }

  function chooseAnotherPoint() {
    clearConfirmedCode(storageKey);
    cancelSelection();
    setQuery('');
    setStorageWarning('');
  }

  return {
    load,
    query,
    cities,
    points,
    selectedCode,
    selectedPoint,
    confirmedPoint,
    validationError,
    storageWarning,
    changeQuery,
    selectPoint,
    confirmSelection,
    cancelSelection,
    chooseAnotherPoint,
    retryLoad: () => setAttempt((value) => value + 1),
  };
}
