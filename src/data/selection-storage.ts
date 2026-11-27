import { confirmPoint, type PickupPoint, type Registry } from './registry';

export const confirmedCodeKey = 'cdek-pickup-point:confirmed-code:v1';
export const demoConfirmedCodeKey = 'cdek-pickup-point:demo-confirmed-code:v1';

export function saveConfirmedCode(code: string, storageKey = confirmedCodeKey): boolean {
  try {
    window.localStorage.setItem(storageKey, code);
    return true;
  } catch {
    return false;
  }
}

export function clearConfirmedCode(storageKey = confirmedCodeKey): void {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ограничения хранилища не должны мешать выбору пункта в текущей вкладке.
  }
}

export function restoreConfirmedPoint(
  registry: Registry,
  storageKey = confirmedCodeKey,
): PickupPoint | null {
  let code: string | null;
  try {
    code = window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
  if (code === null) return null;
  try {
    // Код из браузера не считается подтверждением: проверяем свежий реестр.
    return confirmPoint(registry, code);
  } catch {
    clearConfirmedCode(storageKey);
    return null;
  }
}
