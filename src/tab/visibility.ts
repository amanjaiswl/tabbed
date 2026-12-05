export interface VisibilityHandlers {
  onHidden(at: number): void;
  onVisible(at: number): void;
}

/**
 * Watch the tab's visibility. Each transition fires exactly once (deduped), `at` = Date.now().
 * - visibilitychange: follows document.visibilityState
 * - pagehide (tab closing / bfcache): treated as hidden
 * - pageshow with persisted=true (restored from bfcache): visible if the document is visible
 * The initial state is taken from document.visibilityState and does not fire.
 * Returns an unsubscribe function.
 */
export function watchVisibility(h: VisibilityHandlers): () => void {
  let hidden = document.visibilityState === 'hidden';

  const toHidden = () => {
    if (hidden) return;
    hidden = true;
    h.onHidden(Date.now());
  };
  const toVisible = () => {
    if (!hidden) return;
    hidden = false;
    h.onVisible(Date.now());
  };

  const onChange = () => (document.visibilityState === 'hidden' ? toHidden() : toVisible());
  const onPageHide = () => toHidden();
  const onPageShow = (e: Event) => {
    if ((e as PageTransitionEvent).persisted && document.visibilityState === 'visible') toVisible();
  };

  document.addEventListener('visibilitychange', onChange);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  return () => {
    document.removeEventListener('visibilitychange', onChange);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
  };
}
