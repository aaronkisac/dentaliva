"use client";

import { Button } from "@dentaliva/ui";
import {
  Children,
  cloneElement,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

import { uiString } from "../src/ui-strings";

/**
 * DSN-116: video ızgarasının genişletme kabuğu — CRM'deki "anasayfa limiti"
 * ilk N kartı gösterir, kalanı "Daha Fazlasını Keşfedin" ile AYNI bölümde
 * açar (yönlendirme yok, issue #439). Kart içerikleri server'dan children
 * olarak gelir (DSN-52 dersi: client yalnız görünürlük durumunu tutar).
 * Kart yoksa (total ≤ limit) düğme hiç basılmaz.
 */
export function MediaGrid({
  limit,
  children,
  gridId,
}: {
  limit: number;
  children: ReactNode;
  gridId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const items = Children.toArray(children);
  const hasExtra = items.length > limit;
  return (
    <>
      <div
        id={gridId}
        aria-live="polite"
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {items.map((child, index) =>
          isValidElement(child)
            ? (() => {
                // React 19: cloneElement öncesi props daraltması şart (TS18046).
                const element = child as ReactElement<{ className?: string }>;
                const existing =
                  typeof element.props.className === "string" ? element.props.className : "";
                return cloneElement(element, {
                  className: `${existing} ${index >= limit && !expanded ? "hidden" : ""}`.trim(),
                });
              })()
            : child,
        )}
      </div>
      {hasExtra ? (
        <div className="mt-10 text-center">
          <Button
            variant="gold"
            className="rounded-full px-8"
            aria-expanded={expanded}
            aria-controls={gridId}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? uiString("mediaShowLess") : uiString("mediaShowMore")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
