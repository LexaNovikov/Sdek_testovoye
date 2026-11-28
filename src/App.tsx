import ConfirmationPanel from './components/ConfirmationPanel';
import SearchPanel from './components/SearchPanel';
import RegistryInfo from './components/RegistryInfo';
import { jsonRegistrySource, type RegistrySource } from './data/registry';
import { useIsMobile } from './hooks/useIsMobile';
import { usePickupSelection } from './hooks/usePickupSelection';

interface Props {
  source?: RegistrySource;
  storageKey?: string;
}

export default function App({ source = jsonRegistrySource, storageKey }: Props) {
  const isMobile = useIsMobile();
  const selection = usePickupSelection(source, storageKey);
  const unavailablePoint =
    selection.load.status === 'ready'
      ? selection.load.registry.points.find((point) => !point.available)
      : undefined;

  function handleCancel() {
    const code = selection.selectedCode;
    selection.cancelSelection();
    document.getElementById(`point-radio-${code}`)?.focus({ preventScroll: true });
  }

  function handleChooseAnother() {
    selection.chooseAnotherPoint();
    window.requestAnimationFrame(() => {
      document.getElementById('search')?.focus({ preventScroll: true });
    });
  }

  return (
    <div className="page">
      <header className="header">
        <p className="test-title">Тестовое</p>
      </header>
      <main>
        {selection.load.status === 'ready' && selection.load.registry.demo && (
          <aside className="demo-notice" aria-label="Демонстрационный режим">
            <strong>Демонстрационный режим</strong>
            <p>
              Здесь вымышленные пункты, которые не подходят для оформления доставки.
              {unavailablePoint && (
                <>
                  {' '}
                  Для проверки недоступного ПВЗ введите <code>{unavailablePoint.code}</code> — его
                  нельзя выбрать и подтвердить.
                </>
              )}
            </p>
          </aside>
        )}
        <div className="intro">
          <h1>{selection.confirmedPoint ? 'Пункт выдачи выбран' : 'Выберите пункт выдачи'}</h1>
        </div>

        {selection.confirmedPoint ? (
          <div className="confirmed-layout">
            <ConfirmationPanel
              point={selection.confirmedPoint}
              confirmed
              storageWarning={selection.storageWarning}
              onSubmit={handleChooseAnother}
            />
          </div>
        ) : (
          <div className="workspace">
            <SearchPanel
              load={selection.load}
              query={selection.query}
              location={selection.locationFilters}
              hasFilters={selection.hasFilters}
              onReset={selection.resetFilters}
              points={selection.points}
              totalCount={selection.totalCount}
              canShowMore={selection.canShowMore}
              onShowMore={selection.showMore}
              selectedCode={selection.selectedCode}
              isMobile={isMobile}
              validationError={selection.validationError}
              onQueryChange={selection.changeQuery}
              onRetry={selection.retryLoad}
              onSelect={selection.selectPoint}
              onConfirm={selection.confirmSelection}
              onCancel={handleCancel}
            />
            {!isMobile && (
              <ConfirmationPanel
                point={selection.selectedPoint}
                validationError={selection.validationError}
                onSubmit={selection.confirmSelection}
              />
            )}
          </div>
        )}
      </main>
      {selection.load.status === 'ready' && <RegistryInfo registry={selection.load.registry} />}
    </div>
  );
}
