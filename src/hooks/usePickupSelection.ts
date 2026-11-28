import { useEffect, useMemo, useState } from 'react';
import { getCountries, getCountryCode } from '../data/locations';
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

const pageSize = 20;

export function usePickupSelection(source: RegistrySource, storageKey = confirmedCodeKey) {
  const [load, setLoad] = useState<RegistryLoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [city, setCity] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [confirmedPoint, setConfirmedPoint] = useState<PickupPoint | null>(null);
  const [validationError, setValidationError] = useState('');
  const [storageWarning, setStorageWarning] = useState('');
  const [visibleCount, setVisibleCount] = useState(pageSize);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadRegistry() {
      setLoad({ status: 'loading' });
      setCountryCode('');
      setCity('');
      setSelectedCode(null);
      setConfirmedPoint(null);
      setValidationError('');
      setStorageWarning('');
      setVisibleCount(pageSize);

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

  const registry = load.status === 'ready' ? load.registry : null;
  const matchingPoints = useMemo(
    () =>
      registry
        ? searchPoints(registry, query).filter(
            (point) =>
              (!countryCode || getCountryCode(point) === countryCode) &&
              (!city || point.city === city),
          )
        : [],
    [registry, query, countryCode, city],
  );
  const points = matchingPoints.slice(0, visibleCount);
  const selectedPoint = matchingPoints.find((point) => point.code === selectedCode);
  const countries = useMemo(() => getCountries(registry?.points ?? []), [registry]);
  const cities = useMemo(
    () =>
      countryCode && registry
        ? [
            ...new Set(
              registry.points
                .filter((point) => getCountryCode(point) === countryCode)
                .map((point) => point.city),
            ),
          ].sort((a, b) => a.localeCompare(b, 'ru'))
        : [],
    [registry, countryCode],
  );

  function changeCountry(value: string) {
    setCountryCode(value);
    setCity('');
    setVisibleCount(pageSize);
    cancelSelection();
  }

  function changeCity(value: string) {
    setCity(value);
    setVisibleCount(pageSize);
    cancelSelection();
  }

  function resetFilters() {
    setCountryCode('');
    setCity('');
    changeQuery('');
  }

  function cancelSelection() {
    setSelectedCode(null);
    setConfirmedPoint(null);
    setValidationError('');
  }

  function changeQuery(value: string) {
    setQuery(value);
    setVisibleCount(pageSize);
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
    resetFilters();
    setStorageWarning('');
    setVisibleCount(pageSize);
  }

  return {
    load,
    query,
    locationFilters: {
      countries,
      cities,
      countryCode,
      city,
      onCountryChange: changeCountry,
      onCityChange: changeCity,
    },
    hasFilters: Boolean(query || countryCode || city),
    resetFilters,
    points,
    totalCount: matchingPoints.length,
    canShowMore: visibleCount < matchingPoints.length,
    showMore: () => setVisibleCount((count) => count + pageSize),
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
