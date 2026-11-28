import { expect, it } from 'vitest';
import raw from '../../public/data/pickup-points.json';
import { confirmPoint, parseRegistry, searchPoints } from './registry';

const registry = parseRegistry(raw);

it('сохраняет полный размер выгрузки и уникальные коды', () => {
  if ('sourceTotal' in raw && typeof raw.sourceTotal === 'number') {
    expect(registry.points.length).toBe(raw.sourceTotal);
  }
  expect(registry.points.length).toBeGreaterThan(0);
  expect(new Set(registry.points.map((point) => point.code)).size).toBe(registry.points.length);
});

it('не предлагает и не подтверждает недоступные записи из полной выгрузки', () => {
  const unavailable = registry.points.filter((point) => !point.available);
  for (const point of unavailable) {
    expect(searchPoints(registry, point.code).some((result) => result.code === point.code)).toBe(
      false,
    );
    expect(() => confirmPoint(registry, point.code)).toThrow();
  }
});
