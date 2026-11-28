import { useEffect, useId, useRef } from 'react';
import type { PickupPoint } from '../data/registry';
import { getCountryCode, getCountryName } from '../data/locations';

interface Props {
  point?: PickupPoint;
  confirmed?: boolean;
  inline?: boolean;
  validationError?: string;
  storageWarning?: string;
  onSubmit: () => void;
  onCancel?: () => void;
}

function ParcelIcon() {
  return (
    <div className="parcel" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <path
          d="m50 12 35 20v39L50 91 15 71V32Z"
          fill="var(--accent-soft)"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="m15 32 35 20 35-20M50 52v39M32 22l35 20v15l-12 7V49L21 29"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="m25 65 12 7" stroke="currentColor" strokeWidth="2" />
      </svg>
    </div>
  );
}

function PointAddress({ point }: { point: PickupPoint }) {
  return (
    <>
      <span className="point-country">{getCountryName(getCountryCode(point))}</span>
      <strong>{point.city}</strong>
      <p>{point.address}</p>
      <span className="code">{point.code}</span>
    </>
  );
}

export default function ConfirmationPanel({
  point,
  confirmed = false,
  inline = false,
  validationError,
  storageWarning,
  onSubmit,
  onCancel,
}: Props) {
  const headingId = useId();
  const successRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (confirmed) successRef.current?.focus();
  }, [confirmed]);

  return (
    <aside
      className={`selection-panel${inline ? ' selection-panel-inline' : ''}`}
      aria-labelledby={headingId}
    >
      {!inline && <ParcelIcon />}
      <h2 id={headingId}>Ваш пункт выдачи</h2>

      {point && confirmed && (
        <section
          className="confirmed"
          ref={successRef}
          tabIndex={-1}
          aria-label="Выбор подтверждён"
        >
          <span className="confirmed-title">✓ Выбор подтверждён</span>
          <PointAddress point={point} />
        </section>
      )}
      {point && !confirmed && (
        <div className="selected-details">
          <PointAddress point={point} />
        </div>
      )}
      {!point && (
        <p className="selection-hint">
          Выберите удобный адрес в списке.
          <br />
          Затем подтвердите свой выбор.
        </p>
      )}

      {validationError && (
        <p role="alert" className="validation-error">
          {validationError}
        </p>
      )}
      {confirmed && storageWarning && (
        <p role="status" className="storage-warning">
          {storageWarning}
        </p>
      )}

      <div className="confirmation-actions">
        <button type="button" className="primary" disabled={!point} onClick={onSubmit}>
          {confirmed ? 'Выбрать другой пункт' : 'Подтвердить выбор'}
        </button>
        {onCancel && (
          <button type="button" className="cancel-selection" onClick={onCancel}>
            Отмена
          </button>
        )}
      </div>
    </aside>
  );
}
