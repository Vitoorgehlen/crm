import { Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

type ParagraphIndentAttributes = {
  indentLeft?: number;
  indentRight?: number;
  firstLineIndent?: number;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    paragraphIndent: {
      setParagraphIndent: (attributes: ParagraphIndentAttributes) => ReturnType;
    };
  }
}

export const ParagraphIndent = Extension.create({
  name: "paragraphIndent",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph"],
        attributes: {
          indentLeft: {
            default: 0,
            parseHTML: (element) =>
              Number.parseFloat(element.style.marginLeft) || 0,
            renderHTML: ({ indentLeft }) =>
              indentLeft ? { style: `margin-left: ${indentLeft}px` } : {},
          },

          indentRight: {
            default: 0,
            parseHTML: (element) =>
              Number.parseFloat(element.style.marginRight) || 0,
            renderHTML: ({ indentRight }) =>
              indentRight ? { style: `margin-right: ${indentRight}px` } : {},
          },

          firstLineIndent: {
            default: 0,
            parseHTML: (element) =>
              Number.parseFloat(element.style.textIndent) || 0,
            renderHTML: ({ firstLineIndent }) =>
              firstLineIndent
                ? { style: `text-indent: ${firstLineIndent}px` }
                : {},
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setParagraphIndent:
        (attributes) =>
        ({ tr, state, dispatch }) => {
          const targets: {
            pos: number;
            node: ProseMirrorNode;
          }[] = [];

          const { from, to, empty } = state.selection;

          if (empty) {
            const $from = state.selection.$from;

            for (let depth = $from.depth; depth > 0; depth--) {
              const node = $from.node(depth);

              if (node.type.name === "paragraph") {
                targets.push({
                  pos: $from.before(depth),
                  node,
                });
                break;
              }
            }
          } else {
            state.doc.nodesBetween(from, to, (node, pos) => {
              if (node.type.name === "paragraph") {
                targets.push({ pos, node });
              }
            });
          }

          if (targets.length === 0) return false;

          for (const { pos, node } of targets) {
            tr.setNodeMarkup(
              pos,
              undefined,
              {
                ...node.attrs,
                ...attributes,
              },
              node.marks,
            );
          }

          if (dispatch) dispatch(tr);

          return true;
        },
    };
  },
});
