export const AUTH_POPUP_SEEN_KEY = 'koombo_auth_popup_seen';
export const AUTH_COMPLETED_KEY = 'koombo_auth_completed';
export const OPEN_AUTH_EVENT = 'koombo:open-auth';

export type AuthPopupMode = 'signin' | 'signup';

export function markAuthPopupSeen() {
  try {
    localStorage.setItem(AUTH_POPUP_SEEN_KEY, '1');
  } catch {}
}

export function markAuthCompleted() {
  try {
    localStorage.setItem(AUTH_COMPLETED_KEY, '1');
    localStorage.setItem(AUTH_POPUP_SEEN_KEY, '1');
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('koombo:auth-completed'));
  }
}

export function hasAuthenticated() {
  try {
    return (
      localStorage.getItem(AUTH_COMPLETED_KEY) === '1' ||
      !!localStorage.getItem('koombo_buyer_token') ||
      !!localStorage.getItem('seller_token') ||
      !!localStorage.getItem('connector_token')
    );
  } catch {
    return false;
  }
}

export function openAuthPopup(mode: AuthPopupMode) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_AUTH_EVENT, { detail: { mode } }));
}
