const PAGE_SELECTOR = '.sdt-page-enter, [data-motion-page]';
const LIST_SELECTOR = '.sdt-v2-task-row, .sdt-board-task, .sdt-task-card';
const POPUP_SELECTOR = '.sdt-task-editor, [role="tooltip"], [role="listbox"]';

function readMotionValue(token, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!value) return fallback;
  if (value.endsWith('ms')) return Number.parseFloat(value);
  if (value.endsWith('s')) return Number.parseFloat(value) * 1000;
  return fallback;
}

function readMotionEasing(token, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback;
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
}

function animateElement(element, kind, index = 0) {
  if (!(element instanceof HTMLElement) || element.dataset.motionAnimated === 'true') return;
  if (prefersReducedMotion() || typeof element.animate !== 'function') {
    element.dataset.motionAnimated = 'true';
    return;
  }

  element.dataset.motionAnimated = 'true';
  const options = kind === 'page'
    ? { duration: readMotionValue('--motion-page-duration', 300), easing: readMotionEasing('--motion-page-ease', 'ease-in-out'), fill: 'both' }
    : kind === 'list'
      ? { duration: readMotionValue('--motion-list-duration', 300), delay: Math.min(index, 7) * readMotionValue('--motion-list-stagger', 45), easing: readMotionEasing('--motion-modal-enter-ease', 'cubic-bezier(0.16, 1, 0.3, 1)'), fill: 'both' }
      : { duration: readMotionValue('--motion-modal-enter-duration', 250), easing: readMotionEasing('--motion-modal-enter-ease', 'cubic-bezier(0.16, 1, 0.3, 1)'), fill: 'both' };
  const frames = kind === 'page'
    ? [{ opacity: 0, transform: 'translate3d(8px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }]
    : kind === 'list'
      ? [{ opacity: 0, transform: 'translate3d(0,15px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }]
      : [{ opacity: 0, transform: 'translate3d(0,10px,0) scale(.95)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }];
  element.animate(frames, options);
}

/** Installs one lightweight observer for newly mounted pages, cards and popups. */
export function installUiMotion(root = document.body) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  const scan = (node) => {
    if (!(node instanceof HTMLElement)) return;
    if (node.matches(PAGE_SELECTOR)) animateElement(node, 'page');
    if (node.matches(POPUP_SELECTOR) && !node.closest('.sdt-drawer-layer')) animateElement(node, 'popup');
    const lists = node.matches(LIST_SELECTOR) ? [node] : [...node.querySelectorAll(LIST_SELECTOR)];
    lists.forEach((item, index) => animateElement(item, 'list', index));
    node.querySelectorAll(PAGE_SELECTOR).forEach(item => animateElement(item, 'page'));
    node.querySelectorAll(POPUP_SELECTOR).forEach(item => {
      if (!item.closest('.sdt-drawer-layer')) animateElement(item, 'popup');
    });
  };
  scan(root);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      record.addedNodes.forEach(scan);
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  return () => observer.disconnect();
}
