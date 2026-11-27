import type { Registry } from '../data/registry';

export default function RegistryInfo({ registry }: { registry: Registry }) {
  const formattedDate = registry.verifiedAt
    ? new Date(`${registry.verifiedAt}T00:00:00Z`).toLocaleDateString('ru-RU', { timeZone: 'UTC' })
    : null;

  return (
    <footer className="registry-info">
      <p>
        {registry.demo ? 'Учебный реестр с вымышленными ПВЗ' : 'Данные проверены: '}
        {!registry.demo && <time dateTime={registry.verifiedAt ?? undefined}>{formattedDate}</time>}
      </p>
      <nav aria-label="Источники и проверка">
        <a href="https://www.cdek.ru/ru/offices/" target="_blank" rel="noreferrer">
          Каталог СДЭК
        </a>
        {registry.demo ? (
          <a href="./">Вернуться к реальным ПВЗ</a>
        ) : (
          <a href="?demo=unavailable">Проверить недоступный ПВЗ</a>
        )}
      </nav>
    </footer>
  );
}
