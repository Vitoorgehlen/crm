import type { JSONContent } from "@tiptap/core";
import type { Editor } from "@tiptap/react";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import {
  ContractStatus,
  PageMargins,
  PERSON_TYPE_OPTIONS,
  TextTransform,
  type ContractVariableData,
  type PartyValues,
  type PersonContext,
  type PersonType,
} from "@/types";

const CSS_PX_PER_MM = 96 / 25.4;

export const PAGE_WIDTH = 210 * CSS_PX_PER_MM;
export const PAGE_HEIGHT = 297 * CSS_PX_PER_MM;

export const PAGE_GAP = 40;
export const PAGE_MARGIN = 25 * CSS_PX_PER_MM;

export const DEFAULT_PAGE_MARGINS: PageMargins = {
  top: PAGE_MARGIN,
  bottom: PAGE_MARGIN,
  left: PAGE_MARGIN,
  right: PAGE_MARGIN,
};

export const PARTY_OPTIONS = {
  buyer: PERSON_TYPE_OPTIONS,
  seller: PERSON_TYPE_OPTIONS.map((option) => ({
    ...option,
    label: option.label.replace("Comprador", "Vendedor"),
  })),
};

export function getPersonLabel(
  context: PersonContext,
  sellerType: PersonType,
  buyerType: PersonType,
): string {
  const personType = context === "seller" ? sellerType : buyerType;
  const options = PARTY_OPTIONS[context];

  return options.find((option) => option.value === personType)?.label ?? "";
}

export function getVariableDescription(
  variable: ContractVariableData,
  context: PersonContext,
): string {
  const offset = context === "buyer" ? 4 : 0;

  return variable.options
    .slice(offset, offset + 4)
    .filter((option) => option.trim() !== "")
    .join(" / ");
}

export function getVariableText(
  variable: ContractVariableData,
  context: PersonContext,
  sellerType: PersonType,
  buyerType: PersonType,
): string {
  if (variable.variableType === "conditional") {
    return variable.options[0] ?? variable.label;
  }

  const personType = context === "seller" ? sellerType : buyerType;
  const options = PARTY_OPTIONS[context];

  const index = options.findIndex((option) => option.value === personType);
  const contextOffset = context === "buyer" ? 4 : 0;

  return variable.options[contextOffset + index] ?? variable.label;
}

export function createEmptyPartyValues(): PartyValues {
  return {
    buyer: Object.fromEntries(
      PERSON_TYPE_OPTIONS.map(({ value }) => [value, ""]),
    ),
    seller: Object.fromEntries(
      PERSON_TYPE_OPTIONS.map(({ value }) => [value, ""]),
    ),
  } as PartyValues;
}

export function getContextOptions(
  sellerType: PersonType,
  buyerType: PersonType,
): { value: PersonContext; label: string }[] {
  return [
    {
      value: "seller",
      label: getPersonLabel("seller", sellerType, buyerType),
    },
    {
      value: "buyer",
      label: getPersonLabel("buyer", sellerType, buyerType),
    },
  ];
}

export const CONTRACT_STATUS_OPTIONS: {
  label: string;
  value: ContractStatus;
}[] = [
  { label: "Rascunho", value: "DRAFT" },
  { label: "Finalizado", value: "FINALIZED" },
  { label: "Assinado", value: "SIGNED" },
];

export function getInitialPageMargins(
  margins?: Partial<PageMargins> | null,
): PageMargins {
  return {
    ...DEFAULT_PAGE_MARGINS,
    ...margins,
  };
}

export function transformTextCase(
  text: string,
  transform: TextTransform,
  capitalizationState?: { applied: boolean },
): string {
  if (transform === "uppercase") {
    return text.toLocaleUpperCase("pt-BR");
  }

  if (transform === "lowercase") {
    return text.toLocaleLowerCase("pt-BR");
  }

  const lowerText = text.toLocaleLowerCase("pt-BR");

  return lowerText.replace(/\p{L}/u, (letter) => {
    if (capitalizationState?.applied) {
      return letter;
    }

    if (capitalizationState) {
      capitalizationState.applied = true;
    }

    return letter.toLocaleUpperCase("pt-BR");
  });
}

export function applyTextTransform(
  editor: Editor | null,
  transform: TextTransform,
  setError: (message: string) => void,
): void {
  if (!editor) return;

  if (editor.state.selection.empty) {
    setError("Selecione um trecho do texto primeiro.");
    return;
  }

  setError("");

  editor
    .chain()
    .focus()
    .command(({ tr, state }) => {
      type TransformOperation =
        | {
            kind: "text";
            from: number;
            to: number;
            originalText: string;
            marks: ProseMirrorNode["marks"];
            transformedText?: string;
          }
        | {
            kind: "variable";
            pos: number;
            attrs: ProseMirrorNode["attrs"];
            marks: ProseMirrorNode["marks"];
            transformedText?: string;
            variableTransform?: TextTransform;
          };

      const { from, to } = state.selection;
      const operations: TransformOperation[] = [];

      state.doc.nodesBetween(from, to, (node, pos) => {
        if (node.isText) {
          const start = Math.max(from, pos);
          const end = Math.min(to, pos + node.nodeSize);

          if (start >= end) return;

          operations.push({
            kind: "text",
            from: start,
            to: end,
            originalText: (node.text ?? "").slice(start - pos, end - pos),
            marks: node.marks,
          });

          return;
        }

        if (node.type.name === "contractVariable") {
          operations.push({
            kind: "variable",
            pos,
            attrs: node.attrs,
            marks: node.marks,
          });
        }
      });

      if (operations.length === 0) return false;

      operations.sort((a, b) => {
        const posA = a.kind === "text" ? a.from : a.pos;
        const posB = b.kind === "text" ? b.from : b.pos;

        return posA - posB;
      });

      const capitalizationState = { applied: false };

      for (const operation of operations) {
        if (operation.kind === "text") {
          operation.transformedText = transformTextCase(
            operation.originalText,
            transform,
            capitalizationState,
          );
        } else {
          const alreadyCapitalized = capitalizationState.applied;

          operation.transformedText = transformTextCase(
            String(operation.attrs.displayText ?? ""),
            transform,
            capitalizationState,
          );

          operation.variableTransform =
            transform === "capitalize"
              ? alreadyCapitalized
                ? "lowercase"
                : "capitalize"
              : transform;
        }
      }

      for (const operation of [...operations].reverse()) {
        if (operation.kind === "text") {
          if (operation.transformedText === operation.originalText) {
            continue;
          }

          tr.replaceWith(
            operation.from,
            operation.to,
            state.schema.text(operation.transformedText ?? "", operation.marks),
          );
        } else {
          tr.setNodeMarkup(
            operation.pos,
            undefined,
            {
              ...operation.attrs,
              displayText: operation.transformedText,
              textTransform: operation.variableTransform,
            },
            operation.marks,
          );
        }
      }

      return true;
    })
    .run();
}

export function resetTextFormatting(
  editor: Editor | null,
  variables: ContractVariableData[],
  sellerType: PersonType,
  buyerType: PersonType,
  setError: (message: string) => void,
): void {
  if (!editor) return;

  const { state, view } = editor;
  const { from, to, empty } = state.selection;
  const tr = state.tr;

  setError("");

  const preserveConditionalMarks = (marks: typeof state.storedMarks) =>
    marks?.filter((mark) => mark.type.name === "conditionalVariable") ?? [];

  if (empty) {
    tr.setStoredMarks(
      preserveConditionalMarks(
        state.storedMarks ?? state.selection.$from.marks(),
      ),
    );

    view.dispatch(tr);
    view.focus();
    return;
  }

  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.type.name === "paragraph" || node.type.name === "heading") {
      if (node.attrs.textAlign) {
        tr.setNodeMarkup(
          pos,
          undefined,
          {
            ...node.attrs,
            textAlign: null,
          },
          node.marks,
        );
      }
    }

    if (!node.isInline) return;

    if (node.isText) {
      const start = Math.max(from, pos);
      const end = Math.min(to, pos + node.nodeSize);

      if (start >= end) return;

      node.marks.forEach((mark) => {
        if (mark.type.name === "conditionalVariable") return;

        tr.removeMark(start, end, mark.type);
      });

      return;
    }

    const preservedMarks = node.marks.filter(
      (mark) => mark.type.name === "conditionalVariable",
    );

    if (node.type.name === "contractVariable") {
      const [context, variableId] = String(node.attrs.variableId ?? "").split(
        ".",
      );

      const variable = variables.find((item) => String(item.id) === variableId);

      const displayText =
        variable?.variableType === "party" &&
        (context === "seller" || context === "buyer")
          ? getVariableText(variable, context, sellerType, buyerType)
          : undefined;

      const attrs = {
        ...node.attrs,
        textTransform: null,
        ...(displayText !== undefined ? { displayText } : {}),
      };

      tr.setNodeMarkup(pos, undefined, attrs, preservedMarks);

      return;
    }

    if (node.marks.some((mark) => mark.type.name !== "conditionalVariable")) {
      tr.setNodeMarkup(pos, undefined, node.attrs, preservedMarks);
    }
  });

  tr.setStoredMarks(
    preserveConditionalMarks(
      state.storedMarks ?? state.selection.$from.marks(),
    ),
  );

  view.dispatch(tr.scrollIntoView());
  view.focus();
}

// ========================================
// CONTEÚDO DE VARIÁVEIS CONDICIONAIS
// ========================================

export function addConditionalToContent(
  nodes: JSONContent[],
  conditionalId: string,
  variableName: string,
): JSONContent[] {
  return nodes.map((node) => {
    const updatedNode: JSONContent = { ...node };

    if (node.type === "contractVariable") {
      const attrs = node.attrs ?? {};

      const current = Array.isArray(attrs.conditionalVariables)
        ? (attrs.conditionalVariables as string[])
        : [];

      updatedNode.attrs = {
        ...attrs,
        conditionalVariables: current.includes(conditionalId)
          ? current
          : [...current, conditionalId],
      };
    }

    if (node.type === "text") {
      const marks = (node.marks ?? []).filter(
        (mark) => mark.type !== "conditionalVariable",
      );

      updatedNode.marks = [
        ...marks,
        {
          type: "conditionalVariable",
          attrs: {
            variableId: conditionalId,
            variableName,
            enabled: false,
          },
        },
      ];
    }

    if (node.content?.length) {
      updatedNode.content = addConditionalToContent(
        node.content,
        conditionalId,
        variableName,
      );
    }

    return updatedNode;
  });
}

export function findFirstTextNode(
  nodes: JSONContent[],
): JSONContent | undefined {
  for (const node of nodes) {
    if (node.type === "text") {
      return node;
    }

    if (node.content?.length) {
      const found = findFirstTextNode(node.content);

      if (found) return found;
    }
  }

  return undefined;
}

export function buildConditionalContent(
  text: string,
  source: {
    content: JSONContent[];
    openStart: number;
    openEnd: number;
  },
) {
  const firstParagraph = source.content.find(
    (node) => node.type === "paragraph",
  );

  const firstText = findFirstTextNode(source.content);

  return {
    content: [
      {
        type: "paragraph",
        ...(firstParagraph?.attrs ? { attrs: firstParagraph.attrs } : {}),
        content: [
          {
            type: "text",
            text,
            ...(firstText?.marks?.length ? { marks: firstText.marks } : {}),
          },
        ],
      },
    ],
    openStart: source.openStart,
    openEnd: source.openEnd,
  };
}
