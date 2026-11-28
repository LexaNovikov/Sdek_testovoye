import type { PickupPoint } from '../data/registry';
import type { RegistryLoadState } from '../hooks/usePickupSelection';
import AnimatedSearchInput from './AnimatedSearchInput';
import PickupPointList from './PickupPointList';
import LocationFilters, { type LocationFiltersProps } from './LocationFilters';

interface Props {
  load: RegistryLoadState;
  query: string;
  location: Omit<LocationFiltersProps, 'disabled'>;
  hasFilters: boolean;
  onReset: () => void;
  points: PickupPoint[];
  totalCount: number;
  canShowMore: boolean;
  selectedCode: string | null;
  isMobile: boolean;
  validationError: string;
  onQueryChange: (query: string) => void;
  onRetry: () => void;
  onSelect: (code: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  onShowMore: () => void;
}

export default function SearchPanel({
  load,
  query,
  location,
  hasFilters,
  onReset,
  points,
  totalCount,
  canShowMore,
  selectedCode,
  isMobile,
  validationError,
  onQueryChange,
  onRetry,
  onSelect,
  onConfirm,
  onCancel,
  onShowMore,
}: Props) {
  return (
    <section className="search-panel" aria-labelledby="search-heading">
      <div className="section-top">
        <h2 id="search-heading">Город, адрес или код пункта</h2>
      </div>
      <LocationFilters {...location} disabled={load.status !== 'ready'} />
      <div className="search-field">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
        <AnimatedSearchInput
          value={query}
          onChange={onQueryChange}
          disabled={load.status !== 'ready'}
        />
      </div>

      <div className="filter-actions">
        {hasFilters && (
          <button className="reset" type="button" onClick={onReset}>
            Сбросить
          </button>
        )}
      </div>

      <div className="results" aria-busy={load.status === 'loading'}>
        {load.status === 'loading' && (
          <div className="state" role="status">
            <span className="spinner" />
            <h3>Загружаем пункты выдачи</h3>
            <p>Это займёт совсем немного времени.</p>
          </div>
        )}
        {load.status === 'error' && (
          <div className="state error" role="alert">
            <span className="state-icon">!</span>
            <h3>Не удалось загрузить пункты</h3>
            <p>Проверьте подключение и попробуйте ещё раз.</p>
            <button className="secondary" onClick={onRetry}>
              Повторить загрузку
            </button>
          </div>
        )}
        {load.status === 'ready' && (
          <>
            <div className="results-heading" role="status">
              <span>Доступные пункты</span>
              <span>{totalCount}</span>
            </div>
            {isMobile && validationError && (
              <p role="alert" className="validation-error">
                {validationError}
              </p>
            )}
            {points.length === 0 ? (
              <div className="state">
                <span className="state-icon">⌕</span>
                <h3>Пункты выдачи не найдены</h3>
                <p>Попробуйте другой город, часть адреса или код пункта.</p>
              </div>
            ) : (
              <PickupPointList
                points={points}
                selectedCode={selectedCode}
                isMobile={isMobile}
                onSelect={onSelect}
                onConfirm={onConfirm}
                onCancel={onCancel}
              />
            )}
            {canShowMore && (
              <button type="button" className="show-more" onClick={onShowMore}>
                Показать ещё · {points.length} из {totalCount}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
