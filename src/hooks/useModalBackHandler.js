import { useEffect, useRef } from 'react';

/**
 * Shared LIFO overlay stack so mobile browser / Android hardware Back button
 * always closes the topmost open modal, form, or slide-over drawer first
 * before allowing the background app to navigate backward.
 */
const overlayStack = [];
let nextModalSeq = 1;
let pendingManualBacks = 0;
let listenerAttached = false;

const handleGlobalPopState = () => {
  if (pendingManualBacks > 0) {
    pendingManualBacks -= 1;
    return;
  }

  if (overlayStack.length === 0) return;

  const topEntry = overlayStack.pop();
  if (!topEntry) return;

  topEntry.closedByPopState = true;
  if (typeof topEntry.onCloseRef.current === 'function') {
    topEntry.onCloseRef.current();
  }
};

const ensurePopStateListener = () => {
  if (listenerAttached || typeof window === 'undefined') return;
  window.addEventListener('popstate', handleGlobalPopState);
  listenerAttached = true;
};

/**
 * Intercepts browser/hardware Back while `isOpen` is true and invokes `onClose`.
 * Supports stacked overlays cleanly and removes its history entry when closed manually.
 */
export const useModalBackHandler = (isOpen, onClose) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;

    ensurePopStateListener();

    const modalId = `modal-${nextModalSeq++}`;
    const entry = {
      id: modalId,
      onCloseRef,
      closedByPopState: false
    };

    const currentState = window.history.state && typeof window.history.state === 'object'
      ? window.history.state
      : {};
    const currentTab = currentState.tab || window.location.hash.replace(/^#/, '') || 'dashboard';
    const currentUrl = window.location.hash || `#${currentTab}`;

    window.history.pushState(
      { ...currentState, tab: currentTab, modalOpen: true, modalId },
      '',
      currentUrl
    );
    overlayStack.push(entry);

    return () => {
      const idx = overlayStack.indexOf(entry);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }

      if (!entry.closedByPopState && window.history.state?.modalId === modalId) {
        pendingManualBacks += 1;
        window.history.back();
      }
    };
  }, [isOpen]);
};
