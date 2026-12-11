"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import "./cart-line-motion.css";

type Line = { id: string };

type Exits<T> = { order: readonly T[]; ids: ReadonlySet<string> };

/** Retain outgoing rows in place without altering the cart store. */
export function useCartLinePresence<T extends Line>(lines: readonly T[]) {
  let [exits, setExits] = useState<Exits<T> | null>(null);
  let rows: { line: T; exiting: boolean }[];

  if (exits) {
    let liveById = new Map(lines.map((line) => [line.id, line]));
    let restored: Set<string> | undefined;
    rows = [];
    for (let snapshot of exits.order) {
      let id = snapshot.id;
      let live = liveById.get(id);
      if (live) {
        rows.push({ line: live, exiting: false });
        liveById.delete(id);
        if (exits.ids.has(id)) {
          restored ??= new Set();
          restored.add(id);
        }
      } else if (exits.ids.has(id)) {
        rows.push({ line: snapshot, exiting: true });
      }
    }
    for (let line of liveById.values()) rows.push({ line, exiting: false });

    // Hydrogen put the same line back after a failed remove; cancel its exit.
    if (restored) {
      let ids = new Set(exits.ids);
      for (let id of restored) ids.delete(id);
      setExits(ids.size ? { order: exits.order, ids } : null);
    }
  } else {
    rows = lines.map((line) => ({ line, exiting: false }));
  }

  function retain(id: string) {
    let order = rows.map(({ line }) => line);
    setExits((current) => ({
      order,
      ids: new Set([...(current?.ids ?? []), id]),
    }));
  }

  function finish(id: string) {
    setExits((current) => {
      if (!current?.ids.has(id)) return current;
      let ids = new Set(current.ids);
      ids.delete(id);
      return ids.size ? { order: current.order, ids } : null;
    });
  }

  return { rows, retain, finish };
}

export function CartLineMotion({
  exiting = false,
  onExit,
  children,
}: {
  exiting?: boolean;
  onExit?: () => void;
  children: ReactNode;
}) {
  let row = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    if (!exiting || !onExit) return;
    let animation = row.current?.getAnimations()[0];
    if (!animation) {
      onExit();
      return;
    }
    let active = true;
    let complete = () => {
      if (active) onExit();
    };
    animation.finished.then(complete, complete);
    return () => {
      active = false;
    };
  }, [exiting, onExit]);

  return (
    <li
      ref={row}
      className="cart-line-motion"
      data-exiting={exiting || undefined}
      inert={exiting || undefined}
    >
      <div>{children}</div>
    </li>
  );
}
