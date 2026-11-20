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
const TICKS_PER_CM = 5;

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

    if (!ruler) return;

    const rect = ruler.getBoundingClientRect();

    if (!rect.width) return;

    function handleMove(moveEvent: PointerEvent) {
      const position = Math.max(
        0,
        Math.min(width, ((moveEvent.clientX - rect.left) / rect.width) * width),
      );

      if (type === "left") {
        onChange({
          indentLeft: Math.min(position, width - indentRight),
        });
      }

      if (type === "right") {
        onChange({
          indentRight: width - Math.max(position, indentLeft),
        });
      }

      if (type === "first") {
        onChange({
          firstLineIndent: Math.max(
            0,
            Math.min(width - indentRight - indentLeft, position - indentLeft),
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
    { length: A4_WIDTH_CM * TICKS_PER_CM + 1 },
    (_, index) => index,
  );

  return (
    <div
      ref={rulerRef}
      className={styles.paragraphRuler}
      style={{ width: `${width}px` }}
    >
      {ticks.map((tick) => {
        const isMajor = tick % TICKS_PER_CM === 0;

        return (
          <span
            key={tick}
            className={isMajor ? styles.rulerTickMajor : styles.rulerTick}
            style={{
              left: `${(tick / (A4_WIDTH_CM * TICKS_PER_CM)) * 100}%`,
            }}
          >
            {isMajor && tick / TICKS_PER_CM < A4_WIDTH_CM && (
              <small>{tick / TICKS_PER_CM}</small>
            )}{" "}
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
