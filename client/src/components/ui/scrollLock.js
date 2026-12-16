const locks = new WeakMap();

function getScrollbarCompensation(element) {
  const document = element.ownerDocument;
  const view = document?.defaultView;
  const root = document?.documentElement;

  if (!view || !root) return 0;

  const scrollbarWidth = view.innerWidth - root.clientWidth;
  if (!Number.isFinite(scrollbarWidth) || scrollbarWidth <= 0) return 0;

  const computedPadding = Number.parseFloat(
    view.getComputedStyle(element).paddingRight,
  );
  return (Number.isFinite(computedPadding) ? computedPadding : 0) + scrollbarWidth;
}

export function lockScroll(element) {
  if (!element || !element.style || typeof element !== 'object') {
    throw new TypeError('Se requiere un elemento con estilos para bloquear el scroll.');
  }

  let state = locks.get(element);
  if (!state) {
    state = {
      count: 0,
      overflow: element.style.overflow,
      paddingRight: element.style.paddingRight,
    };
    const compensatedPadding = getScrollbarCompensation(element);

    element.style.overflow = 'hidden';
    if (compensatedPadding > 0) {
      element.style.paddingRight = `${compensatedPadding}px`;
    }
    locks.set(element, state);
  }

  state.count += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    state.count -= 1;

    if (state.count === 0) {
      element.style.overflow = state.overflow;
      element.style.paddingRight = state.paddingRight;
      locks.delete(element);
    }
  };
}
