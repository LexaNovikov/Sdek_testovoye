import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';

const source = 'https://widget.cdek.ru/service.php';
const output = new URL('../public/data/pickup-points.json', import.meta.url);
const temporaryOutput = new URL('../public/data/pickup-points.json.tmp', import.meta.url);
const pageSize = 500;

async function downloadOffices() {
  const records = [];
  let expectedTotal;
  let page = 0;

  do {
    const url = new URL(source);
    url.search = new URLSearchParams({
      action: 'offices',
      page: String(page),
      size: String(pageSize),
    });
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(40_000),
    });
    if (!response.ok) throw new Error(`Страница ${page}: HTTP ${response.status}`);

    const totalHeader = response.headers.get('x-total-elements');
    const total = Number(totalHeader);
    if (!totalHeader || !Number.isSafeInteger(total) || total <= 0) {
      throw new Error('Сервис не сообщил размер каталога');
    }
    expectedTotal ??= total;
    if (total !== expectedTotal)
      throw new Error('Каталог изменился во время загрузки. Запустите обновление заново.');

    const batch = await response.json();
    const expectedSize = Math.min(pageSize, total - page * pageSize);
    if (!Array.isArray(batch) || batch.length !== expectedSize) {
      throw new Error(`Неполная страница ${page}`);
    }
    records.push(...batch);
    console.log(`Загружено ${records.length} из ${total}`);
    page += 1;
    if (records.length < total) await pause(250);
  } while (records.length < expectedTotal);

  return records;
}

function convertOffices(records) {
  if (!Array.isArray(records) || records.length === 0) throw new Error('Пустой каталог');
  const codes = new Set();

  return records
    .map((office) => {
      const location = office.location;
      const required = [
        office.code,
        location?.city,
        location?.address,
        location?.country_code,
        office.type,
      ];
      if (
        !required.every((value) => typeof value === 'string' && value.trim()) ||
        typeof office.is_handout !== 'boolean'
      ) {
        throw new Error(`Неполная запись: ${office.code ?? 'без кода'}`);
      }
      const code = office.code.trim();
      if (codes.has(code)) throw new Error(`Повторяющийся код: ${code}`);
      codes.add(code);

      return {
        code,
        city: location.city.trim(),
        address: location.address.trim(),
        available: office.is_handout,
        countryCode: location.country_code,
        type: office.type,
        sourceUrl: `${source}?action=offices`,
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code, 'en'));
}

try {
  // Можно передать сохранённый ответ сервиса для повторного преобразования без сети.
  const input = process.argv[2];
  const records = input ? JSON.parse(await readFile(input, 'utf8')) : await downloadOffices();
  const points = convertOffices(records);
  const downloadedAt = new Date();
  const registry = {
    source: `${source}?action=offices`,
    verifiedAt: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(
      downloadedAt,
    ),
    demo: false,
    downloadedAt: downloadedAt.toISOString(),
    sourceTotal: points.length,
    verificationNote:
      'Полная постраничная выгрузка открытого сервиса официального виджета СДЭК. Доступность взята из is_handout. Это снимок списка, возвращённого сервисом, а не гарантия полноты всей сети СДЭК или актуальности на момент выбора.',
    points,
  };

  await writeFile(temporaryOutput, `${JSON.stringify(registry, null, 2)}\n`);
  await rename(temporaryOutput, output);
  console.log(
    `Сохранено ${points.length} записей, доступно для выдачи: ${points.filter((point) => point.available).length}`,
  );
} catch (error) {
  await rm(temporaryOutput, { force: true });
  console.error(error.message);
  process.exitCode = 1;
}
