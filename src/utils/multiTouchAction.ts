import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent } from "react";

const lastTouch = new WeakMap<HTMLElement, number>();
const mousePress = new WeakSet<HTMLButtonElement>();
const scrollableTap = new WeakMap<HTMLButtonElement, { id: number; x: number; y: number }>();
const keyboardClickArmed = new WeakSet<HTMLButtonElement>();
const heldPointers = new WeakMap<HTMLElement, Set<number>>();
const activeHolds = new Map<HTMLButtonElement, (held: boolean) => void>();
const resetHolds = () => {
  for (const [button, change] of activeHolds) {
    const pointers = heldPointers.get(button);
    for (const id of pointers ?? []) {
      try {
        if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
      } catch {
        /* The browser may already have cancelled a backgrounded touch. */
      }
    }
    pointers?.clear();
    change(false);
  }
  activeHolds.clear();
};
if (typeof window !== "undefined") {
  window.addEventListener("blur", resetHolds);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetHolds();
  });
}

/** Action buttons must not wait for a synthetic click: browsers often omit it
 * while another finger owns the movement stick. Keyboard clicks remain usable. */
export function multiTouchAction(action: () => void, touchAction: "none" | "pan-y" = "none") {
  return {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      const button = event.currentTarget;
      if (event.button !== 0 || button.disabled) return;
      if (event.pointerType === "mouse") {
        mousePress.add(button);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      lastTouch.set(button, performance.now());
      mousePress.delete(button);
      keyboardClickArmed.delete(button);
      if (touchAction === "pan-y") {
        scrollableTap.set(button, { id: event.pointerId, x: event.clientX, y: event.clientY });
        return;
      }
      action();
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      if (event.pointerType === "mouse") return;
      const button = event.currentTarget;
      lastTouch.set(button, performance.now());
      const start = scrollableTap.get(button);
      if (start?.id !== event.pointerId) return;
      scrollableTap.delete(button);
      if (!button.disabled && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 12) action();
    },
    onPointerCancel(event: PointerEvent<HTMLButtonElement>) {
      const button = event.currentTarget;
      mousePress.delete(button);
      if (scrollableTap.get(button)?.id === event.pointerId) scrollableTap.delete(button);
      if (event.pointerType !== "mouse") lastTouch.set(button, performance.now());
    },
    onKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const button = event.currentTarget;
      keyboardClickArmed.add(button);
      window.setTimeout(() => keyboardClickArmed.delete(button), 500);
    },
    onClick(event: MouseEvent<HTMLButtonElement>) {
      event.stopPropagation();
      if (event.currentTarget.disabled) return;
      // Safari can label the click synthesized after a touch as a mouse click.
      const physicalMouse = mousePress.delete(event.currentTarget) && event.detail > 0;
      const keyboardActivation = event.detail === 0 && keyboardClickArmed.has(event.currentTarget);
      keyboardClickArmed.delete(event.currentTarget);
      const touchedAt = lastTouch.get(event.currentTarget);
      const compatibilityClick = touchedAt !== undefined &&
        (event.detail > 0 || performance.now() - touchedAt <= 800);
      if (physicalMouse || keyboardActivation || !compatibilityClick) action();
    },
    style: { touchAction },
  };
}

/** Releasing an unrelated finger must not release a held action. */
export function multiTouchHold(change: (held: boolean) => void) {
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    const pointers = heldPointers.get(event.currentTarget);
    if (!pointers?.delete(event.pointerId)) return;
    if (!pointers.size) {
      activeHolds.delete(event.currentTarget);
      change(false);
    }
  };
  return {
    style: { touchAction: "none" as const },
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0 || event.currentTarget.disabled) return;
      event.preventDefault();
      event.stopPropagation();
      let pointers = heldPointers.get(event.currentTarget);
      if (!pointers) {
        pointers = new Set();
        heldPointers.set(event.currentTarget, pointers);
      }
      pointers.add(event.pointerId);
      activeHolds.set(event.currentTarget, change);
      event.currentTarget.setPointerCapture(event.pointerId);
      change(true);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  };
}
