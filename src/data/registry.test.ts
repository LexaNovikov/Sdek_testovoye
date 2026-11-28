import { describe, expect, it, vi } from 'vitest';
import fixture from '../test/fixtures/registry.json';
import { confirmPoint, jsonRegistrySource, parseRegistry, searchPoints } from './registry';

const registry = parseRegistry(fixture);

describe('Поиск по реестру', () => {
  it.each(['мОСКВА', '  Москва   ', '\t МОСКВА \n'])(
    'игнорирует регистр и пробелы: %s',
    (query) => {
      expect(searchPoints(registry, query)).toHaveLength(5);
    },
  );
  it('ищет часть адреса', () => {
    expect(searchPoints(registry, 'примерн')).toHaveLength(2);
  });
  it('ищет код без учёта регистра', () => {
    expect(searchPoints(registry, 'demo-msk-01').map((p) => p.code)).toEqual(['DEMO-MSK-01']);
  });
  it('ищет город и адрес с лишними пробелами', () => {
    expect(searchPoints(registry, ' Москва   учебная  ')).toHaveLength(1);
  });
  it('исключает недоступные пункты, даже при поиске по точному коду', () => {
    expect(searchPoints(registry, '').every((p) => p.available)).toBe(true);
    expect(searchPoints(registry, 'DEMO-MSK-06')).toEqual([]);
  });
  it('не считает произвольный адрес пунктом выдачи', () => {
    expect(searchPoints(registry, 'ул. Несуществующая, д. 404')).toEqual([]);
  });
});

describe('Подтверждение', () => {
  it('возвращает данные из реестра', () => {
    expect(confirmPoint(registry, 'DEMO-MSK-01')).toBe(registry.points[0]);
  });
  it.each(['UNKNOWN', 'DEMO-MSK-06', '', 'ул. Учебная, д. 1'])(
    'отклоняет неподходящий код: %s',
    (code) => {
      expect(() => confirmPoint(registry, code)).toThrow('Выберите доступный пункт');
    },
  );
});

describe('Загрузка и валидация', () => {
  it('загружает и проверяет JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(fixture))));
    try {
      expect(await jsonRegistrySource.load()).toEqual(registry);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('отклоняет HTTP-ошибку', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    try {
      await expect(jsonRegistrySource.load()).rejects.toThrow('503');
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it.each([
    null,
    {},
    { ...fixture, points: [{ code: 'X' }] },
    { ...fixture, points: [fixture.points[0], fixture.points[0]] },
    { ...fixture, verifiedAt: '2026-02-30' },
    { ...fixture, demo: false },
    { ...fixture, verificationNote: 42 },
    { ...fixture, points: [{ ...fixture.points[0], countryCode: 42 }] },
    { ...fixture, points: [{ ...fixture.points[0], countryCode: 'RUS' }] },
  ])('отклоняет повреждённый реестр', (value) => {
    expect(() => parseRegistry(value)).toThrow();
  });
  it('принимает проверенный реестр с датой', () => {
    expect(parseRegistry({ ...fixture, demo: false, verifiedAt: '2026-11-27' }).verifiedAt).toBe(
      '2026-11-27',
    );
  });
});

it('сохраняет код страны и принимает старые записи без него', () => {
  expect(registry.points[0].countryCode).toBe('RU');
  const { countryCode, ...legacyPoint } = fixture.points[0];
  expect(countryCode).toBe('RU');
  const legacy = parseRegistry({ ...fixture, points: [legacyPoint] });
  expect(legacy.points[0].countryCode).toBeUndefined();
});
