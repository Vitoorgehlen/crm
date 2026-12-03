"use client";

import type { Editor } from "@tiptap/core";
import type { RefObject } from "react";

import Tooltip from "@/components/Tools/Tooltip/Tooltip";

import {
  BsJustify,
  BsTextCenter,
  BsTextLeft,
  BsTextRight,
} from "react-icons/bs";
import { IoPrintSharp } from "react-icons/io5";
import { FaEraser, FaSquareRootVariable } from "react-icons/fa6";
import { HiVariable } from "react-icons/hi2";
import { IoIosSave } from "react-icons/io";

import styles from "./page.module.css";
import ParagraphRuler from "@/components/Tools/contract/ParagraphRuler/page";

type ToolbarState = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontSize: string;
  color: string;
  indentLeft?: number;
  indentRight?: number;
  firstLineIndent?: number;
};

interface ContractToolbarProps {
  editor: Editor;
  iCanSave: boolean;
  variablesButtonRef: RefObject<HTMLButtonElement | null>;
  toolbarState: ToolbarState | null;
  pageWidth: number;
  verticalRulerWidth?: number;
  indentLeft: number;
  indentRight: number;
  firstLineIndent: number;
  hasTextSelection: boolean;
  hasUnsavedChanges: boolean;
  onRulerChange: (changes: {
    indentLeft?: number;
    indentRight?: number;
    firstLineIndent?: number;
  }) => void;
  onResetFormatting: () => void;
  onApplyTextTransform: (
    transform: "uppercase" | "capitalize" | "lowercase",
  ) => void;
  onOpenVariables: () => void;
  onOpenConditional: () => void;
  onSave: () => void;
}

export default function ContractToolbar({
  editor,
  iCanSave = false,
  variablesButtonRef,
  toolbarState,
  pageWidth,
  verticalRulerWidth = 28,
  indentLeft,
  indentRight,
  firstLineIndent,
  onRulerChange,
  hasTextSelection,
  hasUnsavedChanges,
  onResetFormatting,
  onApplyTextTransform,
  onOpenVariables,
  onOpenConditional,
  onSave,
}: ContractToolbarProps) {
  if (!toolbarState) return null;

  return (
    <div
      className={styles.toolbarContainer}
      style={{ width: `${pageWidth + verticalRulerWidth + 3}px` }}
    >
      <div className={`glass ${styles.toolbar}`}>
        <div className={styles.toolbarRow}>
          <Tooltip label="Negrito">
            <button
              type="button"
              className={toolbarState.bold ? styles.active : ""}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <strong>B</strong>
            </button>
          </Tooltip>

          <Tooltip label="Itálico">
            <button
              type="button"
              className={toolbarState.italic ? styles.active : ""}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <em>I</em>
            </button>
          </Tooltip>

          <Tooltip label="Sublinhado">
            <button
              type="button"
              className={toolbarState.underline ? styles.active : ""}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <u>U</u>
            </button>
          </Tooltip>

          <span className={styles.separator} />

          <Tooltip label="Limpar toda a formatação">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={onResetFormatting}
            >
              <FaEraser />
            </button>
          </Tooltip>

          <span className={styles.separator} />

          <Tooltip label="Maiúsculas">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onApplyTextTransform("uppercase")}
            >
              <strong>AA</strong>
            </button>
          </Tooltip>

          <Tooltip label="Primeira letra maiúscula">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onApplyTextTransform("capitalize")}
            >
              <strong>Aa</strong>
            </button>
          </Tooltip>

          <Tooltip label="Minúsculas">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onApplyTextTransform("lowercase")}
            >
              <strong>aa</strong>
            </button>
          </Tooltip>

          <span className={styles.separator} />

          <Tooltip label="Tamanho da fonte">
            <select
              value={toolbarState.fontSize}
              className={styles.fontSizeSelect}
              onChange={(event) =>
                editor.chain().focus().setFontSize(event.target.value).run()
              }
            >
              <option value="10px">10 px</option>
              <option value="12px">12 px</option>
              <option value="14px">14 px</option>
              <option value="16px">16 px</option>
              <option value="18px">18 px</option>
              <option value="24px">24 px</option>
            </select>
          </Tooltip>

          <Tooltip label="Cor da fonte">
            <div className={styles.colorPicker}>
              {["#141519", "#FF0000", "#0000FF", "#FFFF00"].map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Cor ${color}`}
                  title={color}
                  className={`${styles.colorOption} ${
                    toolbarState.color === color ? styles.colorSelected : ""
                  }`}
                  style={{ backgroundColor: color }}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => editor.chain().focus().setColor(color).run()}
                />
              ))}
            </div>
          </Tooltip>
        </div>

        <span className={`${styles.separator} ${styles.separatorMobile}`} />
        <div className={styles.toolbarRow}>
          <Tooltip label="Alinhar à esquerda">
            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign("left").run()}
            >
              <BsTextLeft />
            </button>
          </Tooltip>

          <Tooltip label="Centralizar">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                editor.chain().focus().setTextAlign("center").run()
              }
            >
              <BsTextCenter />
            </button>
          </Tooltip>

          <Tooltip label="Justificar">
            <button
              type="button"
              onClick={() =>
                editor.chain().focus().setTextAlign("justify").run()
              }
            >
              <BsJustify />
            </button>
          </Tooltip>

          <Tooltip label="Alinhar à direita">
            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign("right").run()}
            >
              <BsTextRight />
            </button>
          </Tooltip>

          <span className={styles.separator} />

          <Tooltip label="Variáveis">
            <button
              ref={variablesButtonRef}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={onOpenVariables}
            >
              <FaSquareRootVariable />
            </button>
          </Tooltip>

          <Tooltip
            label={
              hasTextSelection
                ? "Adicionar condicional"
                : "Selecione um trecho do texto"
            }
          >
            <button
              type="button"
              className={
                hasTextSelection
                  ? styles.conditionalActive
                  : styles.conditionalDesactive
              }
              onMouseDown={(event) => event.preventDefault()}
              onClick={onOpenConditional}
            >
              <HiVariable />
            </button>
          </Tooltip>

          <Tooltip
            label={iCanSave ? "Salvar" : "Você não tem permissão de salvar"}
          >
            <button
              type="button"
              disabled={!iCanSave}
              onClick={onSave}
              className={
                hasUnsavedChanges || !iCanSave ? styles.unsaved : styles.saved
              }
            >
              <IoIosSave />
            </button>
          </Tooltip>

          <Tooltip label="Imprimir">
            <button type="button" onClick={() => window.print()}>
              <IoPrintSharp />
            </button>
          </Tooltip>
        </div>
      </div>

      <div className={styles.rulerContainer}>
        <ParagraphRuler
          width={pageWidth}
          indentLeft={indentLeft}
          indentRight={indentRight}
          firstLineIndent={firstLineIndent}
          onChange={onRulerChange}
        />
      </div>
    </div>
  );
}
