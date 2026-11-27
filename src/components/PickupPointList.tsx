import { useEffect, useRef } from 'react';
import type { PickupPoint } from '../data/registry';
import ConfirmationPanel from './ConfirmationPanel';

interface Props {
  points: PickupPoint[];
  selectedCode: string | null;
  isMobile: boolean;
  onSelect: (code: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

interface MobileConfirmationProps {
  point: PickupPoint;
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function MobileConfirmation({ point, open, onConfirm, onCancel }: MobileConfirmationProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel || typeof ResizeObserver === 'undefined') return;

    let previousHeight = 0;
    const observer = new ResizeObserver(() => {
      const bounds = panel.getBoundingClientRect();

      // Прокручиваем страницу вместе с раскрытием, а не после анимации.
      if (bounds.height > previousHeight) {
        const viewport = window.visualViewport;
        const visibleBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
        const overflow = bounds.bottom + 16 - visibleBottom;
        if (overflow > 0) window.scrollBy({ top: overflow, behavior: 'instant' });
      }

      previousHeight = bounds.height;
    });

    observer.observe(panel);
    return () => observer.disconnect();
  }, [open]);

  return (
    <div
      ref={panelRef}
      id={`mobile-confirmation-${point.code}`}
      className={`mobile-confirmation${open ? ' is-open' : ''}`}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="mobile-confirmation-clip">
        <ConfirmationPanel point={point} inline onSubmit={onConfirm} onCancel={onCancel} />
      </div>
    </div>
  );
}

export default function PickupPointList({
  points,
  selectedCode,
  isMobile,
  onSelect,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div className="point-list-scroll">
      <fieldset className="point-list">
        <legend className="sr-only">Выберите пункт выдачи</legend>
        {points.map((point) => {
          const selected = selectedCode === point.code;

          return (
            <div className="point-item" key={point.code}>
              <label className={`point${selected ? ' selected' : ''}`}>
                <input
                  id={`point-radio-${point.code}`}
                  type="radio"
                  name="pickup-point"
                  value={point.code}
                  checked={selected}
                  onChange={() => onSelect(point.code)}
                />
                <span className="point-content">
                  <span className="point-city">
                    {point.city}
                    <span className="point-code">{point.code}</span>
                  </span>
                  <span className="point-address">{point.address}</span>
                  <span className="point-status">Доступен для выдачи</span>
                </span>
              </label>
              {isMobile && (
                <MobileConfirmation
                  point={point}
                  open={selected}
                  onConfirm={onConfirm}
                  onCancel={onCancel}
                />
              )}
            </div>
          );
        })}
      </fieldset>
    </div>
  );
}
