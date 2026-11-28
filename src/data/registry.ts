export interface PickupPoint {
  code: string;
  city: string;
  address: string;
  available: boolean;
  countryCode?: string;
}

export interface Registry {
  source: string;
  verifiedAt: string | null;
  demo: boolean;
  verificationNote?: string;
  points: PickupPoint[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parsePickupPoint(value: unknown): PickupPoint {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.code) ||
    !isNonEmptyString(value.city) ||
    !isNonEmptyString(value.address) ||
    typeof value.available !== 'boolean' ||
    (value.countryCode !== undefined &&
      (typeof value.countryCode !== 'string' || !/^[A-Z]{2}$/.test(value.countryCode)))
  ) {
    throw new Error('Неверный формат пункта выдачи');
  }

  return {
    code: value.code.trim(),
    city: value.city.trim(),
    address: value.address.trim(),
    available: value.available,
    ...(value.countryCode !== undefined ? { countryCode: value.countryCode as string } : {}),
  };
}

export function parseRegistry(value: unknown): Registry {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.source) ||
    typeof value.demo !== 'boolean' ||
    !Array.isArray(value.points) ||
    !(value.verifiedAt === null || typeof value.verifiedAt === 'string')
  ) {
    throw new Error('Неверный формат реестра');
  }

  if (value.verificationNote !== undefined && typeof value.verificationNote !== 'string') {
    throw new Error('Неверный формат примечания о проверке');
  }
  if (value.verifiedAt !== null && !isValidDate(value.verifiedAt)) {
    throw new Error('Неверная дата проверки');
  }
  if (value.verifiedAt === null && !value.demo) {
    throw new Error('Для реальных данных нужна дата проверки');
  }

  const points = value.points.map(parsePickupPoint);
  const codes = points.map((point) => point.code);
  if (new Set(codes).size !== codes.length) {
    throw new Error('Повторяющийся код пункта выдачи');
  }

  return {
    source: value.source,
    verifiedAt: value.verifiedAt,
    demo: value.demo,
    ...(value.verificationNote !== undefined ? { verificationNote: value.verificationNote } : {}),
    points,
  };
}

export interface RegistrySource {
  load(signal?: AbortSignal): Promise<Registry>;
}

export function createJsonRegistrySource(filename: string): RegistrySource {
  return {
    async load(signal) {
      const response = await fetch(`${import.meta.env.BASE_URL}data/${filename}`, {
        signal,
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error(`Ошибка загрузки: ${response.status}`);
      }

      return parseRegistry(await response.json());
    },
  };
}

export const jsonRegistrySource = createJsonRegistrySource('pickup-points.json');
export const demoRegistrySource = createJsonRegistrySource('pickup-points-demo.json');

export const normalizeQuery = (value: string) =>
  value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');

export function searchPoints(registry: Registry, query: string): PickupPoint[] {
  const tokens = normalizeQuery(query).split(' ').filter(Boolean);
  return registry.points.filter((point) => {
    const searchable = normalizeQuery(`${point.city} ${point.address} ${point.code}`);
    return point.available && tokens.every((token) => searchable.includes(token));
  });
}

// На подтверждение передаётся только код. Адрес всегда берётся из загруженного реестра.
export function confirmPoint(registry: Registry, code: string): PickupPoint {
  const point = registry.points.find((point) => point.code === code);
  if (!point || !point.available) {
    throw new Error('Выберите доступный пункт из списка');
  }

  return point;
}
