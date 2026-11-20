"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { MdPlayArrow } from "react-icons/md";
import styles from "./page.module.css";

type VerticalMargins = {
  top: number;
  bottom: number;
};

type Props = {
  height: number;
  marginTop: number;
  marginBottom: number;
  onChange: (changes: Partial<VerticalMargins>) => void;
};

const MIN_CONTENT_HEIGHT = 120;

const MIN_MARGIN_TOP = 50;
const MAX_MARGIN_TOP = 250;

const MIN_MARGIN_BOTTOM = 50;
const MAX_MARGIN_BOTTOM = 250;

const A4_HEIGHT_CM = 29.7;
const TICKS_PER_CM = 5;

export default function VerticalRuler({
  height,
  marginTop,
  marginBottom,
  onChange,
}: Props) {
  const rulerRef = useRef<HTMLDivElement>(null);

  function startDrag(
    event: ReactPointerEvent<HTMLButtonElement>,
    side: "top" | "bottom",
  ) {
    event.preventDefault();
    event.stopPropagation();

    const ruler = rulerRef.current;

    if (!ruler) return;

    const rect = ruler.getBoundingClientRect();

    if (!rect.height) return;

    function handleMove(moveEvent: PointerEvent) {
      const position = Math.max(
        0,
        Math.min(
          height,
          ((moveEvent.clientY - rect.top) / rect.height) * height,
        ),
      );

      if (side === "top") {
        const maxTop = Math.min(
          MAX_MARGIN_TOP,
          height - marginBottom - MIN_CONTENT_HEIGHT,
        );

        const minTop = Math.min(MIN_MARGIN_TOP, maxTop);

        onChange({
          top: Math.round(Math.max(minTop, Math.min(position, maxTop))),
        });
      }

      if (side === "bottom") {
        const maxBottom = Math.min(
          MAX_MARGIN_BOTTOM,
          height - marginTop - MIN_CONTENT_HEIGHT,
        );

        const minBottom = Math.min(MIN_MARGIN_BOTTOM, maxBottom);

        onChange({
          bottom: Math.round(
            Math.max(minBottom, Math.min(height - position, maxBottom)),
          ),
        });
      }
    }

    function handleUp() {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    }

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
  }

  const ticks = Array.from(
    {
      length: Math.floor(A4_HEIGHT_CM * TICKS_PER_CM) + 1,
    },
    (_, index) => index / TICKS_PER_CM,
  );

  if (ticks[ticks.length - 1] < A4_HEIGHT_CM) {
    ticks.push(A4_HEIGHT_CM);
  }

  return (
    <div
      ref={rulerRef}
      className={styles.verticalRuler}
      style={{ height: `${height}px` }}
    >
      {ticks.map((tick) => {
        const isMajor = Number.isInteger(tick);

        return (
          <span
            key={tick}
            className={isMajor ? styles.verticalTickMajor : styles.verticalTick}
            style={{
              top: `${(tick / A4_HEIGHT_CM) * 100}%`,
            }}
          >
            {isMajor && (
              <small className={styles.verticalTickLabel}>{tick}</small>
            )}
          </span>
        );
      })}

      <button
        type="button"
        aria-label="Margem superior"
        title="Margem superior"
        className={`${styles.verticalMarker} ${styles.topMarker}`}
        style={{
          top: `${(marginTop / height) * 100}%`,
        }}
        onPointerDown={(event) => startDrag(event, "top")}
      >
        <MdPlayArrow aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Margem inferior"
        title="Margem inferior"
        className={`${styles.verticalMarker} ${styles.bottomMarker}`}
        style={{
          top: `${((height - marginBottom) / height) * 100}%`,
        }}
        onPointerDown={(event) => startDrag(event, "bottom")}
      >
        <MdPlayArrow aria-hidden="true" />
      </button>
    </div>
  );
}
