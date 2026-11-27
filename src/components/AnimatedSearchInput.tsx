import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';

const idleDelay = 600;

interface Props {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

interface CaretPosition {
  left: number;
  top: number;
  height: number;
}

export default function AnimatedSearchInput({ value, disabled, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLSpanElement>(null);
  const composing = useRef(false);
  const idleTimer = useRef<ReturnType<typeof window.setTimeout> | undefined>(undefined);
  const [caret, setCaret] = useState<CaretPosition | null>(null);
  const [idle, setIdle] = useState(false);

  const stopIdle = useCallback(() => {
    window.clearTimeout(idleTimer.current);
    setIdle(false);
  }, []);

  const restartIdle = useCallback(() => {
    stopIdle();
    const input = inputRef.current;
    if (
      !input ||
      document.activeElement !== input ||
      composing.current ||
      input.selectionStart !== input.selectionEnd
    ) {
      return;
    }

    idleTimer.current = window.setTimeout(() => {
      if (
        document.activeElement === input &&
        !composing.current &&
        input.selectionStart === input.selectionEnd
      ) {
        setIdle(true);
      }
    }, idleDelay);
  }, [stopIdle]);

  const updateCaret = useCallback(() => {
    const input = inputRef.current;
    const wrapper = wrapperRef.current;
    const mirror = mirrorRef.current;
    if (
      !input ||
      !wrapper ||
      !mirror ||
      document.activeElement !== input ||
      input.disabled ||
      composing.current ||
      input.selectionStart === null ||
      input.selectionStart !== input.selectionEnd
    ) {
      setCaret(null);
      return;
    }

    const style = getComputedStyle(input);
    // Для двунаправленного текста оставляем точное нативное позиционирование.
    if (style.direction === 'rtl' || /[\u0590-\u08ff]/u.test(input.value)) {
      setCaret(null);
      return;
    }
    mirror.style.font = style.font;
    mirror.style.letterSpacing = style.letterSpacing;
    mirror.textContent = input.value.slice(0, input.selectionStart);
    const inputBox = input.getBoundingClientRect();
    const wrapperBox = wrapper.getBoundingClientRect();
    const paddingLeft = parseFloat(style.paddingLeft) || 0;
    // У type="search" clientLeft может включать нативный внутренний отступ.
    // Берём CSS-границу отдельно, чтобы не учитывать padding дважды.
    const borderLeft = parseFloat(style.borderLeftWidth) || 0;
    const left =
      inputBox.left -
      wrapperBox.left +
      borderLeft +
      paddingLeft +
      mirror.getBoundingClientRect().width -
      input.scrollLeft;
    const right = inputBox.right - wrapperBox.left - (input.value ? 24 : 2);
    if (left < paddingLeft || left > right) {
      setCaret(null);
      return;
    }
    const height = parseFloat(style.fontSize) * 1.25;
    setCaret({ left, top: (wrapperBox.height - height) / 2, height });
  }, []);

  const handleActivity = useCallback(() => {
    updateCaret();
    restartIdle();
  }, [updateCaret, restartIdle]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    restartIdle();
    onChange(event.target.value);
  }

  function handleBlur() {
    stopIdle();
    setCaret(null);
  }

  function handleCompositionStart() {
    composing.current = true;
    handleBlur();
  }

  function handleCompositionEnd() {
    composing.current = false;
    handleActivity();
  }

  useLayoutEffect(updateCaret, [value, disabled, updateCaret]);

  useEffect(() => {
    document.addEventListener('selectionchange', handleActivity);
    document.fonts?.addEventListener('loadingdone', updateCaret);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateCaret) : null;
    if (wrapperRef.current) observer?.observe(wrapperRef.current);
    window.addEventListener('resize', updateCaret);
    return () => {
      document.removeEventListener('selectionchange', handleActivity);
      document.fonts?.removeEventListener('loadingdone', updateCaret);
      window.removeEventListener('resize', updateCaret);
      observer?.disconnect();
      window.clearTimeout(idleTimer.current);
    };
  }, [updateCaret, handleActivity]);

  return (
    <div className={`search-input${caret ? ' has-animated-caret' : ''}`} ref={wrapperRef}>
      <input
        ref={inputRef}
        id="search"
        type="search"
        aria-labelledby="search-heading"
        autoComplete="off"
        placeholder="Например, Чебоксары или CHBK1"
        value={value}
        disabled={disabled}
        onChange={handleChange}
        onFocus={handleActivity}
        onBlur={handleBlur}
        onSelect={handleActivity}
        onKeyDown={stopIdle}
        onKeyUp={handleActivity}
        onPointerDown={stopIdle}
        onClick={handleActivity}
        onScroll={handleActivity}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
      />
      <span ref={mirrorRef} className="search-input-mirror" aria-hidden="true" />
      {caret && (
        <span
          className={`animated-caret${idle ? ' is-idle' : ''}`}
          style={caret}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
