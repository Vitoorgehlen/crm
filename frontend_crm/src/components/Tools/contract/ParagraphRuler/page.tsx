"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { MdPlayArrow } from "react-icons/md";
import styles from "./page.module.css";

type IndentChanges = {
  indentLeft?: number;
  indentRight?: number;
  firstLineIndent?: number;
};

type Props = {
  width: number;
  indentLeft: number;
  indentRight: number;
  firstLineIndent: number;
  onChange: (changes: IndentChanges) => void;
};

const A4_WIDTH_CM = 21;
const TICKS_PER_CM = 4;
const TOTAL_TICKS = A4_WIDTH_CM * TICKS_PER_CM;

export default function ParagraphRuler({
  width,
  indentLeft,
  indentRight,
  firstLineIndent,
  onChange,
}: Props) {
  const rulerRef = useRef<HTMLDivElement>(null);

  function startDrag(
    event: ReactPointerEvent<HTMLButtonElement>,
    type: "left" | "right" | "first",
  ) {
    event.preventDefault();
    event.stopPropagation();

    const ruler = rulerRef.current;

    if (!ruler || !width) return;

    const rect = ruler.getBoundingClientRect();

    if (!rect.width) return;

    const tickSize = width / TOTAL_TICKS;

    function snapToTick(value: number, min: number, max: number) {
      const minTick = Math.ceil(min / tickSize - 0.000001);
      const maxTick = Math.floor(max / tickSize + 0.000001);

      if (minTick > maxTick) {
        return Math.max(min, Math.min(value, max));
      }

      const selectedTick = Math.round(value / tickSize);

      const finalTick = Math.max(minTick, Math.min(selectedTick, maxTick));

      return finalTick * tickSize;
    }

    function handleMove(moveEvent: PointerEvent) {
      const position = Math.max(
        0,
        Math.min(width, ((moveEvent.clientX - rect.left) / rect.width) * width),
      );

      // Recuo esquerdo
      if (type === "left") {
        const maxLeft = width - indentRight;

        onChange({
          indentLeft: snapToTick(position, 0, maxLeft),
        });
      }

      // Recuo direito
      if (type === "right") {
        const minRight = indentLeft;

        const snappedPosition = snapToTick(position, minRight, width);

        onChange({
          indentRight: width - snappedPosition,
        });
      }

      // Recuo da primeira linha
      if (type === "first") {
        const minFirst = indentLeft;
        const maxFirst = width - indentRight;

        const snappedPosition = snapToTick(position, minFirst, maxFirst);

        onChange({
          firstLineIndent: snappedPosition - indentLeft,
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

  const ticks = Array.from({ length: TOTAL_TICKS + 1 }, (_, index) => index);

  return (
    <div
      ref={rulerRef}
      className={styles.paragraphRuler}
      style={{ width: `${width}px` }}
    >
      {ticks.map((tick) => {
        const isMajor = tick % TICKS_PER_CM === 0;

        const isHalf = tick % (TICKS_PER_CM / 2) === 0 && !isMajor;

        const tickClass = isMajor
          ? styles.rulerTickMajor
          : isHalf
            ? styles.rulerTickHalf
            : styles.rulerTick;

        return (
          <span
            key={tick}
            className={tickClass}
            style={{
              left: `${(tick / TOTAL_TICKS) * 100}%`,
            }}
          >
            {isMajor && tick / TICKS_PER_CM < A4_WIDTH_CM && (
              <small>{tick / TICKS_PER_CM}</small>
            )}
          </span>
        );
      })}

      <button
        type="button"
        aria-label="Recuo da primeira linha"
        className={`${styles.rulerMarker} ${styles.firstLine}`}
        style={{
          left: `${((indentLeft + firstLineIndent) / width) * 100}%`,
        }}
        onPointerDown={(event) => startDrag(event, "first")}
      >
        <MdPlayArrow aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Recuo esquerdo"
        className={`${styles.rulerMarker} ${styles.leftIndent}`}
        style={{
          left: `${(indentLeft / width) * 100}%`,
        }}
        onPointerDown={(event) => startDrag(event, "left")}
      >
        <MdPlayArrow aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Recuo direito"
        className={`${styles.rulerMarker} ${styles.rightIndent}`}
        style={{
          left: `${((width - indentRight) / width) * 100}%`,
        }}
        onPointerDown={(event) => startDrag(event, "right")}
      >
        <MdPlayArrow aria-hidden="true" />
      </button>
    </div>
  );
}
