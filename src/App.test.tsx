import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App';
import fixture from './test/fixtures/registry.json';
import { parseRegistry, type RegistrySource } from './data/registry';
import demoFixture from '../public/data/pickup-points-demo.json';
import { confirmedCodeKey, demoConfirmedCodeKey } from './data/selection-storage';

const registry = parseRegistry(fixture);
const source: RegistrySource = { load: async () => registry };

it('подтверждает пункт, позволяет выбрать другой и сбрасывает выбор при изменении запроса', async () => {
  const user = userEvent.setup();
  render(<App source={source} />);
  const button = screen.getByRole('button', { name: 'Подтвердить выбор' });
  expect(button).toBeDisabled();
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-01/ }));
  expect(button).toBeEnabled();
  await user.click(button);
  expect(screen.getByRole('region', { name: 'Выбор подтверждён' })).toHaveTextContent(
    'DEMO-MSK-01',
  );
  expect(screen.getByRole('region', { name: 'Выбор подтверждён' })).toHaveTextContent(
    'ул. Учебная, д. 1',
  );
  await user.click(screen.getByRole('button', { name: 'Выбрать другой пункт' }));
  await user.click(screen.getByRole('radio', { name: /DEMO-MSK-01/ }));
  await user.type(screen.getByRole('searchbox'), 'Москва');
  expect(screen.queryByRole('region', { name: 'Выбор подтверждён' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Подтвердить выбор' })).toBeDisabled();
  expect(screen.getAllByRole('radio').every((radio) => !(radio as HTMLInputElement).checked)).toBe(
    true,
  );
});

it('показывает пустую выдачу и блокирует подтверждение', async () => {
  const user = userEvent.setup();
  render(<App source={source} />);
  await screen.findAllByRole('radio');
  await user.type(screen.getByRole('searchbox'), 'DEMO-MSK-06');
  expect(screen.getByText('Пункты выдачи не найдены')).toBeInTheDocument();
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Подтвердить выбор' })).toBeDisabled();
});

it('сбрасывает неподтверждённый выбор при выборе другого города', async () => {
  const user = userEvent.setup();
  render(<App source={source} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-01/ }));
  await user.selectOptions(screen.getByRole('combobox', { name: 'Страна' }), 'RU');
  await user.selectOptions(screen.getByRole('combobox', { name: 'Город' }), 'Санкт-Петербург');
  expect(screen.getByRole('button', { name: 'Подтвердить выбор' })).toBeDisabled();
  expect(screen.getAllByRole('radio')).toHaveLength(5);
});

it('показывает ошибку и повторяет загрузку', async () => {
  const user = userEvent.setup();
  const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(registry);
  render(<App source={{ load }} />);
  await user.click(await screen.findByRole('button', { name: 'Повторить загрузку' }));
  expect(await screen.findAllByRole('radio')).toHaveLength(10);
  expect(load).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

// matchMedia управляет тем же мобильным режимом, что и CSS (до 800 px).
function useMobileViewport() {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(max-width: 800px)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => vi.unstubAllGlobals());

it('на телефоне раскрывает подтверждение непосредственно под выбранным пунктом', async () => {
  useMobileViewport();
  const user = userEvent.setup();
  render(<App source={source} />);
  const radio = await screen.findByRole('radio', { name: /DEMO-MSK-01/ });
  expect(screen.queryByRole('button', { name: 'Подтвердить выбор' })).not.toBeInTheDocument();
  await user.click(radio);
  const panel = document.getElementById('mobile-confirmation-DEMO-MSK-01')!;
  expect(panel).toHaveAttribute('aria-hidden', 'false');
  expect(panel.previousElementSibling).toContainElement(radio);
  await user.click(screen.getByRole('button', { name: 'Подтвердить выбор' }));
  expect(screen.getByRole('region', { name: 'Выбор подтверждён' })).toHaveTextContent(
    'DEMO-MSK-01',
  );
  expect(screen.getByRole('region', { name: 'Выбор подтверждён' })).toHaveFocus();
});

it('отмена на телефоне сбрасывает выбор, закрывает меню и возвращает фокус к пункту', async () => {
  useMobileViewport();
  const user = userEvent.setup();
  render(<App source={source} />);
  const radio = await screen.findByRole('radio', { name: /DEMO-MSK-01/ });
  await user.click(radio);
  await user.click(screen.getByRole('button', { name: 'Отмена' }));
  expect(radio).not.toBeChecked();
  expect(radio).toHaveFocus();
  const panel = document.getElementById('mobile-confirmation-DEMO-MSK-01')!;
  expect(panel).toHaveAttribute('aria-hidden', 'true');
  expect(panel).toHaveAttribute('inert');
  expect(panel).not.toHaveClass('is-open');
  expect(screen.queryByRole('button', { name: 'Подтвердить выбор' })).not.toBeInTheDocument();
});

it('на телефоне переносит меню и позволяет сменить подтверждённый пункт', async () => {
  useMobileViewport();
  const user = userEvent.setup();
  render(<App source={source} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-01/ }));
  await user.click(screen.getByRole('radio', { name: /DEMO-MSK-02/ }));
  expect(document.getElementById('mobile-confirmation-DEMO-MSK-01')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
  expect(document.getElementById('mobile-confirmation-DEMO-MSK-02')).toHaveAttribute(
    'aria-hidden',
    'false',
  );
  await user.click(screen.getByRole('button', { name: 'Подтвердить выбор' }));
  expect(screen.getByRole('region', { name: 'Выбор подтверждён' })).toHaveTextContent(
    'DEMO-MSK-02',
  );
  await user.click(screen.getByRole('button', { name: 'Выбрать другой пункт' }));
  expect(screen.queryByRole('region', { name: 'Выбор подтверждён' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Отмена' })).not.toBeInTheDocument();
});

it('изменение запроса на телефоне закрывает меню и снимает выбор', async () => {
  useMobileViewport();
  const user = userEvent.setup();
  render(<App source={source} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-01/ }));
  await user.type(screen.getByRole('searchbox'), 'Москва');
  expect(screen.queryByRole('button', { name: 'Подтвердить выбор' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('radio').every((radio) => !(radio as HTMLInputElement).checked)).toBe(
    true,
  );
});

it('сохраняет подтверждённый код и восстанавливает выбор после перезагрузки приложения', async () => {
  const user = userEvent.setup();
  const { unmount } = render(<App source={source} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-01/ }));
  expect(localStorage.getItem(confirmedCodeKey)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Подтвердить выбор' }));
  expect(localStorage.getItem(confirmedCodeKey)).toBe('DEMO-MSK-01');
  unmount();
  render(<App source={source} />);
  expect(await screen.findByRole('region', { name: 'Выбор подтверждён' })).toHaveTextContent(
    'DEMO-MSK-01',
  );
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Выбрать другой пункт' })).toBeEnabled();
});

it.each(['UNKNOWN', 'DEMO-MSK-06', ''])(
  'не восстанавливает неизвестный или недоступный код: %s',
  async (code) => {
    localStorage.setItem(confirmedCodeKey, code);
    render(<App source={source} />);
    await screen.findAllByRole('radio');
    expect(screen.queryByRole('region', { name: 'Выбор подтверждён' })).not.toBeInTheDocument();
    expect(localStorage.getItem(confirmedCodeKey)).toBeNull();
  },
);

it('при восстановлении берёт актуальный адрес из реестра', async () => {
  localStorage.setItem(confirmedCodeKey, 'DEMO-MSK-01');
  const updatedRegistry = {
    ...registry,
    points: registry.points.map((point) =>
      point.code === 'DEMO-MSK-01' ? { ...point, address: 'Новый адрес, 10' } : point,
    ),
  };
  render(<App source={{ load: async () => updatedRegistry }} />);
  const confirmed = await screen.findByRole('region', { name: 'Выбор подтверждён' });
  expect(confirmed).toHaveTextContent('Новый адрес, 10');
  expect(confirmed).not.toHaveTextContent('ул. Учебная, д. 1');
});

it('смена пункта удаляет сохранённый выбор и позволяет сохранить новый', async () => {
  const user = userEvent.setup();
  localStorage.setItem(confirmedCodeKey, 'DEMO-MSK-01');
  const { unmount } = render(<App source={source} />);
  await user.click(await screen.findByRole('button', { name: 'Выбрать другой пункт' }));
  expect(localStorage.getItem(confirmedCodeKey)).toBeNull();
  unmount();
  render(<App source={source} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-02/ }));
  await user.click(screen.getByRole('button', { name: 'Подтвердить выбор' }));
  expect(localStorage.getItem(confirmedCodeKey)).toBe('DEMO-MSK-02');
});

it('не сохраняет неподтверждённый выбор', async () => {
  const user = userEvent.setup();
  const { unmount } = render(<App source={source} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-01/ }));
  unmount();
  render(<App source={source} />);
  await screen.findAllByRole('radio');
  expect(screen.queryByRole('region', { name: 'Выбор подтверждён' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('radio').every((radio) => !(radio as HTMLInputElement).checked)).toBe(
    true,
  );
});

it('сохраняет код при ошибке загрузки и восстанавливает только после успешного повтора', async () => {
  const user = userEvent.setup();
  localStorage.setItem(confirmedCodeKey, 'DEMO-MSK-01');
  const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(registry);
  render(<App source={{ load }} />);
  const retry = await screen.findByRole('button', { name: 'Повторить загрузку' });
  expect(localStorage.getItem(confirmedCodeKey)).toBe('DEMO-MSK-01');
  expect(screen.queryByRole('region', { name: 'Выбор подтверждён' })).not.toBeInTheDocument();
  await user.click(retry);
  expect(await screen.findByRole('region', { name: 'Выбор подтверждён' })).toHaveTextContent(
    'DEMO-MSK-01',
  );
});

it('позволяет подтвердить пункт при запрете записи в localStorage и сообщает об этом', async () => {
  const user = userEvent.setup();
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Storage blocked');
  });
  render(<App source={source} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-MSK-01/ }));
  await user.click(screen.getByRole('button', { name: 'Подтвердить выбор' }));
  expect(screen.getByRole('region', { name: 'Выбор подтверждён' })).toHaveTextContent(
    'DEMO-MSK-01',
  );
  expect(screen.getByRole('status')).toHaveTextContent('Браузер не разрешил сохранить выбор');
});

it('работает при запрете чтения localStorage', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Storage blocked');
  });
  render(<App source={source} />);
  expect(await screen.findAllByRole('radio')).toHaveLength(10);
  expect(screen.getByRole('button', { name: 'Подтвердить выбор' })).toBeDisabled();
});

it.each([false, true])(
  'показывает дату реестра до и после подтверждения (мобильный режим: %s)',
  async (mobile) => {
    if (mobile) useMobileViewport();
    const user = userEvent.setup();
    const source: RegistrySource = {
      load: async () => ({ ...registry, demo: false, verifiedAt: '2026-11-27' }),
    };
    render(<App source={source} />);
    expect(await screen.findByText('27.11.2026')).toHaveAttribute('dateTime', '2026-11-27');
    await user.click(screen.getByRole('radio', { name: /DEMO-MSK-01/ }));
    await user.click(screen.getByRole('button', { name: 'Подтвердить выбор' }));
    expect(screen.getByText('27.11.2026')).toBeInTheDocument();
  },
);

it('не показывает дату при ошибке загрузки', async () => {
  render(
    <App
      source={{
        load: async () => {
          throw new Error('offline');
        },
      }}
    />,
  );
  await screen.findByRole('button', { name: 'Повторить загрузку' });
  expect(screen.queryByText(/Данные проверены/)).not.toBeInTheDocument();
});

it('позволяет проверить недоступный пункт в готовом демонстрационном реестре', async () => {
  const user = userEvent.setup();
  const demoRegistry = parseRegistry(demoFixture);
  render(<App source={{ load: async () => demoRegistry }} storageKey={demoConfirmedCodeKey} />);
  await screen.findAllByRole('radio');
  expect(screen.getByRole('complementary', { name: 'Демонстрационный режим' })).toHaveTextContent(
    'вымышленные',
  );
  await user.type(screen.getByRole('searchbox'), 'DEMO-CHBK-06');
  expect(screen.getByText('Пункты выдачи не найдены')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Подтвердить выбор' })).toBeDisabled();
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
});

it('демонстрационный режим не меняет сохранённый реальный пункт', async () => {
  const user = userEvent.setup();
  localStorage.setItem(confirmedCodeKey, 'CHBK1');
  const demoRegistry = parseRegistry(demoFixture);
  render(<App source={{ load: async () => demoRegistry }} storageKey={demoConfirmedCodeKey} />);
  await user.click(await screen.findByRole('radio', { name: /DEMO-CHBK-01/ }));
  await user.click(screen.getByRole('button', { name: 'Подтвердить выбор' }));
  expect(localStorage.getItem(demoConfirmedCodeKey)).toBe('DEMO-CHBK-01');
  expect(localStorage.getItem(confirmedCodeKey)).toBe('CHBK1');
  await user.click(screen.getByRole('button', { name: 'Выбрать другой пункт' }));
  expect(localStorage.getItem(demoConfirmedCodeKey)).toBeNull();
  expect(localStorage.getItem(confirmedCodeKey)).toBe('CHBK1');
});

it('показывает большой список порциями и ищет по всему реестру', async () => {
  const user = userEvent.setup();
  const largeRegistry = {
    ...registry,
    points: Array.from({ length: 45 }, (_, index) => ({
      ...registry.points[0],
      code: `BULK-${String(index + 1).padStart(2, '0')}`,
      city: `Город ${index + 1}`,
    })),
  };
  render(<App source={{ load: async () => largeRegistry }} />);
  expect(await screen.findAllByRole('radio')).toHaveLength(20);
  await user.click(screen.getByRole('button', { name: /Показать ещё/ }));
  expect(screen.getAllByRole('radio')).toHaveLength(40);
  await user.click(screen.getByRole('button', { name: /Показать ещё/ }));
  expect(screen.getAllByRole('radio')).toHaveLength(45);
  expect(screen.queryByRole('button', { name: /Показать ещё/ })).not.toBeInTheDocument();
  await user.type(screen.getByRole('searchbox'), 'BULK-45');
  expect(screen.getAllByRole('radio')).toHaveLength(1);
  await user.clear(screen.getByRole('searchbox'));
  expect(screen.getAllByRole('radio')).toHaveLength(20);
});

it('фильтрует города по стране, сочетает фильтры с поиском и сбрасывает их', async () => {
  const user = userEvent.setup();
  const international = parseRegistry({
    ...fixture,
    points: [
      {
        code: 'RU-1',
        countryCode: 'RU',
        city: 'Общий город',
        address: 'Первая улица',
        available: true,
      },
      {
        code: 'RU-2',
        countryCode: 'RU',
        city: 'Другой город',
        address: 'Вторая улица',
        available: true,
      },
      {
        code: 'BY-1',
        countryCode: 'BY',
        city: 'Общий город',
        address: 'Первая улица',
        available: true,
      },
      { code: 'BY-2', countryCode: 'BY', city: 'Минск', address: 'Первая улица', available: false },
    ],
  });
  render(<App source={{ load: async () => international }} />);
  await screen.findAllByRole('radio');
  const country = screen.getByRole('combobox', { name: 'Страна' });
  const city = screen.getByRole('combobox', { name: 'Город' });
  expect(city).toBeDisabled();
  await user.selectOptions(country, 'RU');
  expect(screen.queryByRole('option', { name: 'Минск' })).not.toBeInTheDocument();
  await user.selectOptions(city, 'Общий город');
  expect(screen.getAllByRole('radio')).toHaveLength(1);
  await user.click(screen.getByRole('radio', { name: /RU-1/ }));
  await user.selectOptions(country, 'BY');
  expect(city).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Подтвердить выбор' })).toBeDisabled();
  expect(screen.getAllByRole('radio')).toHaveLength(1);
  expect(screen.getByRole('radio', { name: /BY-1/ })).toBeInTheDocument();
  await user.type(screen.getByRole('searchbox'), 'RU-1');
  expect(screen.getByText('Пункты выдачи не найдены')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Сбросить' }));
  expect(country).toHaveValue('');
  expect(city).toBeDisabled();
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getAllByRole('radio')).toHaveLength(3);
});

it('блокирует фильтры, пока реестр не загружен', async () => {
  render(
    <App
      source={{
        load: async () => {
          throw new Error('offline');
        },
      }}
    />,
  );
  expect(screen.getByRole('combobox', { name: 'Страна' })).toBeDisabled();
  expect(screen.getByRole('combobox', { name: 'Город' })).toBeDisabled();
  await screen.findByRole('button', { name: 'Повторить загрузку' });
  expect(screen.getByRole('combobox', { name: 'Страна' })).toBeDisabled();
});
