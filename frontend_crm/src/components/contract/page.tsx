"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { TextSelection } from "@tiptap/pm/state";
import { PaginationPlus } from "tiptap-pagination-plus";
import { Fragment, Slice } from "@tiptap/pm/model";

import {
  ConditionalVariable,
  ContractVariable,
  conditionalProtectionKey,
} from "@/utils/contract/contractVariables";
import { ParagraphIndent } from "@/utils/contract/ParagraphIndent";
import VerticalRuler from "../Tools/contract/VerticalRuler/page";
import CustomSelect from "@/components/Tools/Select/CustomSelect";
import WarningDeal from "@/components/Warning/DefaultWarning";

import {
  ContractProps,
  ContractStatus,
  ContractVariableData,
  PageMargins,
  PartyValues,
  PersonContext,
  PersonType,
  TextTransform,
} from "@/types";

import { FaTrashAlt } from "react-icons/fa";
import { IoReturnUpBackOutline } from "react-icons/io5";

import styles from "./page.module.css";
import {
  addConditionalToContent,
  applyTextTransform,
  buildConditionalContent,
  CONTRACT_STATUS_OPTIONS,
  createEmptyPartyValues,
  DEFAULT_PAGE_MARGINS,
  getContextOptions,
  getInitialPageMargins,
  getVariableDescription,
  getVariableText,
  PAGE_GAP,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  PARTY_OPTIONS,
  resetTextFormatting,
  transformTextCase,
} from "@/utils/contract/contractEditorHelpers";
import ContractToolbar from "./toolbar/page";
import PartyVariablePanel from "./partyVariablesPanel/page";
import CreatePartyVariablePanel from "./partyVariablesPanel/createPartyVariables";
import ConditionalVariableSection from "./conditionalSection/page";
import Tooltip from "../Tools/Tooltip/Tooltip";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function ContractEditor(props: ContractProps) {
  const { contractId, contractName, contractContent, onBack, onDeleted } =
    props;
  const router = useRouter();
  const { token, permissions, isLoading } = useAuth();

  const [name, setName] = useState(contractName ?? "");

  const generatedStatus = props.mode === "generated" ? props.status : undefined;

  const generatedSellerType =
    props.mode === "generated" ? props.sellerType : undefined;

  const generatedBuyerType =
    props.mode === "generated" ? props.buyerType : undefined;

  const [status, setStatus] = useState<ContractStatus>(
    props.mode === "generated" ? props.status : "DRAFT",
  );
  const [sellerType, setSellerType] = useState<PersonType>(
    props.mode === "generated" ? props.sellerType : "SINGULAR_M",
  );
  const [buyerType, setBuyerType] = useState<PersonType>(
    props.mode === "generated" ? props.buyerType : "SINGULAR_M",
  );

  const initialPageMargins = getInitialPageMargins(props.pageMargins);

  const [pageMargins, setPageMargins] =
    useState<PageMargins>(initialPageMargins);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);
  const [showDeleteWarning, setShowDeleteWarning] = useState(false);

  const [personContext, setPersonContext] = useState<PersonContext>("seller");
  const [cardPosition, setCardPosition] = useState({ top: 0 });

  const [variables, setVariables] = useState<ContractVariableData[]>([]);
  const [selectedVariableId, setSelectedVariableId] = useState("");
  const [variableType, setVariableType] = useState<"party" | "conditional">(
    "party",
  );
  const [newVariableName, setNewVariableName] = useState("");
  const [conditionalText, setConditionalText] = useState("");
  const [hasTextSelection, setHasTextSelection] = useState(false);
  const [editingVariableId, setEditingVariableId] = useState<string | null>(
    null,
  );
  const [variableToDelete, setVariableToDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const [isOpenVariables, setIsOpenVariables] = useState(false);
  const [isOpenCreateVariables, setIsOpenCreateVariables] = useState(false);
  const [isOpenCreateConditional, setIsOpenCreateConditional] = useState(false);
  const [verticalRulerTop, setVerticalRulerTop] = useState(0);

  const [sharedWithUserIds, setSharedWithUserIds] = useState<number[]>(
    props.allowedUserIds ?? [],
  );
  const [companyUsers, setCompanyUsers] = useState<
    Array<{
      id: number;
      name?: string;
      role: string;
      canReadContracts: boolean;
      canReadTemplates: boolean;
    }>
  >([]);
  const adminUser = companyUsers.find((user) => user.role === "ADMIN");

  const contextOptions = getContextOptions(sellerType, buyerType);
  const statusOptions = CONTRACT_STATUS_OPTIONS;

  const emptyPartyValues = createEmptyPartyValues();

  const [partyValues, setPartyValues] = useState<PartyValues>(emptyPartyValues);

  const iCanSave =
    contractId === null
      ? props.mode === "generated"
        ? permissions.includes("CONTRACT_CREATE")
        : permissions.includes("CONTRACT_TEMPLATE_CREATE")
      : props.mode === "generated"
        ? permissions.includes("CONTRACT_UPDATE")
        : permissions.includes("CONTRACT_TEMPLATE_UPDATE");

  const iCanDelete =
    props.mode === "generated"
      ? permissions.includes("CONTRACT_DELETE")
      : permissions.includes("CONTRACT_TEMPLATE_DELETE");

  const variableContextQuery = (() => {
    if (props.mode === "template") {
      return props.contractId !== null
        ? `templateId=${props.contractId}`
        : null;
    }

    if (props.contractId !== null) {
      return `generatedContractId=${props.contractId}`;
    }

    return props.templateId > 0 ? `templateId=${props.templateId}` : null;
  })();

  const [isMobile, setIsMobile] = useState(false);
  const [editorScale, setEditorScale] = useState(1);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  function resetVariables() {
    setNewVariableName("");
    setPartyValues(emptyPartyValues);
    setEditingVariableId(null);

    setConditionalText("");
    setVariableType("party");

    conditionalSelectionRef.current = null;

    setIsOpenCreateVariables(false);
    setIsOpenCreateConditional(false);
    setIsOpenVariables(false);
  }

  const variableInsert = (variableId: string) => {
    if (!editor) return;

    const variable = variables.find((item) => String(item.id) === variableId);

    if (!variable || variable.variableType !== "party") return;

    const insertion = partyInsertionRef.current;

    const from = insertion?.from ?? editor.state.selection.from;
    const to = insertion?.to ?? editor.state.selection.to;

    const fontSize = insertion?.fontSize ?? getFontSizeAtPosition(from);

    editor
      .chain()
      .focus()
      .insertContentAt({ from, to }, [
        {
          type: "contractVariable",
          attrs: {
            variableId: `${personContext}.${variable.id}`,
            variableName: variable.label,
            displayText: getVariableText(
              variable,
              personContext,
              sellerType,
              buyerType,
            ),
            fontSize,
          },
        },
        {
          type: "text",
          text: " ",
        },
      ])
      .setTextSelection(from + 2)
      .run();

    partyInsertionRef.current = {
      from: from + 2,
      to: from + 2,
      fontSize,
    };
  };

  function refreshVariables(
    context: PersonContext,
    personType: PersonType,
    variableList: ContractVariableData[] = variables,
  ) {
    if (!editor) return;

    const variablesById = new Map(
      variableList.map((variable) => [String(variable.id), variable]),
    );

    const options = PARTY_OPTIONS[context];
    const index = options.findIndex((option) => option.value === personType);

    if (index === -1) return;

    editor.commands.command(({ tr, state }) => {
      state.doc.descendants((node, pos) => {
        if (node.type.name !== "contractVariable") return;

        const conditionalIds = Array.isArray(node.attrs.conditionalVariables)
          ? (node.attrs.conditionalVariables as string[])
          : [];

        const belongsToConditional =
          conditionalIds.length > 0 ||
          node.marks.some((mark) => mark.type.name === "conditionalVariable");

        if (belongsToConditional) return;

        const [nodeContext, nodeId] = String(node.attrs.variableId ?? "").split(
          ".",
        );

        if (nodeContext !== context) return;

        const variable = variablesById.get(nodeId);

        if (!variable || variable.variableType !== "party") return;

        const optionIndex = index + (context === "buyer" ? 4 : 0);

        const originalDisplayText = (
          variable.options[optionIndex] ?? variable.label
        ).trim();

        const textTransform = node.attrs.textTransform as TextTransform | null;

        const displayText = textTransform
          ? transformTextCase(originalDisplayText, textTransform)
          : originalDisplayText;
        const variableName = variable.label;

        if (
          node.attrs.displayText === displayText &&
          node.attrs.variableName === variableName
        ) {
          return;
        }
        tr.setNodeMarkup(
          pos,
          undefined,
          {
            ...node.attrs,
            displayText,
            variableName,
          },
          node.marks,
        );
      });

      return true;
    });
  }

  function openVariablesPanel() {
    const button = variablesButtonRef.current;

    if (!button) return;

    if (editor) {
      const { from, to } = editor.state.selection;

      partyInsertionRef.current = {
        from,
        to,
        fontSize: getFontSizeAtPosition(from),
      };
    }

    const rect = button.getBoundingClientRect();

    setCardPosition({
      top: rect.bottom + 3,
    });

    setSelectedVariableId("");
    setIsOpenVariables(true);
  }

  function getFontSizeAtPosition(position: number): string {
    if (!editor) return "12px";

    const { node, offset } = editor.view.domAtPos(position);

    const adjacentNode = node.childNodes[offset] ?? node.childNodes[offset - 1];

    const element =
      adjacentNode instanceof HTMLElement
        ? adjacentNode
        : (adjacentNode?.parentElement ??
          (node instanceof HTMLElement ? node : node.parentElement) ??
          editor.view.dom);

    return window.getComputedStyle(element).fontSize;
  }

  function openCreateConditionalVariable() {
    if (!editor) return;
    const { from, to } = editor.state.selection;

    if (from === to) {
      setError("Selecione um trecho do contrato primeiro.");
      return;
    }

    const slice = editor.state.doc.slice(from, to);

    const text = slice.content.textBetween(
      0,
      slice.content.size,
      " ",
      (leafNode) => {
        if (leafNode.type.name === "contractVariable") {
          return (
            leafNode.attrs.displayText || `[${leafNode.attrs.variableName}]`
          );
        }

        return "";
      },
    );

    if (!text.trim()) {
      setError("Selecione um trecho de texto válido.");
      return;
    }

    const savedSelection = {
      from,
      to,
      text,
      content: {
        content: slice.content.toJSON() as JSONContent[],
        openStart: slice.openStart,
        openEnd: slice.openEnd,
      },
    };

    resetVariables();

    conditionalSelectionRef.current = savedSelection;

    setVariableType("conditional");
    setConditionalText(text);
    setIsOpenCreateConditional(true);
  }

  function toggleConditionalVariable(variableId: string) {
    if (!editor) return;

    const markType = editor.schema.marks.conditionalVariable;
    if (!markType) return;

    const fullId = `conditional.${variableId}`;

    const matches: {
      from: number;
      to: number;
      enabled: boolean;
    }[] = [];

    editor.state.doc.descendants((node, pos) => {
      if (!node.isText && node.type.name !== "contractVariable") {
        return;
      }

      const mark = node.marks.find(
        (item) =>
          item.type.name === "conditionalVariable" &&
          item.attrs.variableId === fullId,
      );

      const hasInAttrs =
        node.type.name === "contractVariable" &&
        Array.isArray(node.attrs.conditionalVariables) &&
        node.attrs.conditionalVariables.includes(fullId);

      if (!mark && !hasInAttrs) return;

      matches.push({
        from: pos,
        to: pos + node.nodeSize,
        enabled: mark?.attrs.enabled === true,
      });
    });

    if (matches.length === 0) {
      const variable = variables.find((item) => String(item.id) === variableId);

      if (!variable || variable.variableType !== "conditional") {
        return;
      }

      insertConditionalAtCursor(variable);
      return;
    }

    const currentlyEnabled = matches.some((match) => match.enabled);
    const nextEnabled = !currentlyEnabled;

    const tr = editor.state.tr;

    for (const match of matches) {
      tr.addMark(
        match.from,
        match.to,
        markType.create({
          variableId: fullId,
          variableName:
            variables.find((item) => String(item.id) === variableId)?.label ??
            "",
          enabled: nextEnabled,
        }),
      );
    }

    if (tr.docChanged) {
      editor.view.dispatch(tr);
    }
  }

  function insertConditionalAtCursor(variable: ContractVariableData) {
    if (!editor) return;

    const savedContent = variable.content;

    if (!savedContent?.content?.length) {
      setError(
        "Esta variável condicional não possui o conteúdo estruturado salvo. Recrie a variável para preservar os promitentes.",
      );
      return;
    }

    const conditionalId = `conditional.${variable.id}`;

    const content = addConditionalToContent(
      savedContent.content,
      conditionalId,
      variable.label,
    );

    const fragment = Fragment.fromJSON(editor.schema, content);

    const slice = new Slice(
      fragment,
      savedContent.openStart,
      savedContent.openEnd,
    );

    const selection = editor.state.selection;

    const position = selection.empty ? selection.from : selection.to;

    try {
      const transaction = editor.state.tr.replaceRange(
        position,
        position,
        slice,
      );

      const cursorPosition = transaction.mapping.map(position, 1);

      const cursorSelection = TextSelection.near(
        transaction.doc.resolve(cursorPosition),
        1,
      );

      transaction.setSelection(cursorSelection);

      transaction.setStoredMarks(
        cursorSelection.$from
          .marks()
          .filter((mark) => mark.type.name !== "conditionalVariable"),
      );

      editor.view.dispatch(transaction.scrollIntoView());
      editor.view.focus();

      setError("");
    } catch (error) {
      console.error("Erro ao inserir a variável condicional:", error);
      setError("Não foi possível inserir a variável condicional.");
    }
  }

  function editConditionalVariable(variable: ContractVariableData) {
    if (!variable.content?.content?.length) {
      setError(
        "Esta variável condicional não possui conteúdo estruturado salvo.",
      );
      return;
    }

    conditionalSelectionRef.current = {
      from: 0,
      to: 0,
      text: variable.options[0] ?? variable.label,
      content: variable.content,
    };

    setEditingVariableId(String(variable.id));
    setNewVariableName(variable.label);
    setVariableType("conditional");
    setConditionalText(variable.options[0] ?? variable.label);

    setError("");
  }

  function refreshConditionalVariableContent(variable: ContractVariableData) {
    if (!editor || !variable.content?.content?.length) return;

    const conditionalId = `conditional.${variable.id}`;
    const doc = editor.state.doc;

    const ranges: { from: number; to: number }[] = [];

    doc.descendants((node, pos) => {
      if (!node.isText && node.type.name !== "contractVariable") {
        return;
      }

      const hasMark = node.marks.some(
        (mark) =>
          mark.type.name === "conditionalVariable" &&
          mark.attrs.variableId === conditionalId,
      );

      const hasAttribute =
        node.type.name === "contractVariable" &&
        Array.isArray(node.attrs.conditionalVariables) &&
        node.attrs.conditionalVariables.includes(conditionalId);

      if (!hasMark && !hasAttribute) return;

      const from = pos;
      const to = pos + node.nodeSize;

      const previous = ranges[ranges.length - 1];

      const gap = previous ? from - previous.to : -1;

      const sameRange =
        previous &&
        (gap <= 0 ||
          (gap === 2 && doc.textBetween(previous.to, from, "") === ""));

      if (previous && sameRange) {
        previous.to = Math.max(previous.to, to);
      } else {
        ranges.push({ from, to });
      }
    });

    if (ranges.length === 0) return;

    const content = addConditionalToContent(
      variable.content.content,
      conditionalId,
      variable.label,
    );

    const fragment = Fragment.fromJSON(editor.schema, content);

    const slice = new Slice(
      fragment,
      variable.content.openStart,
      variable.content.openEnd,
    );

    const tr = editor.state.tr;

    for (const range of [...ranges].reverse()) {
      tr.replaceRange(range.from, range.to, slice);
    }

    tr.setMeta(conditionalProtectionKey, "remove-conditional");

    if (tr.docChanged) {
      editor.view.dispatch(tr.scrollIntoView());
    }
  }

  function removeVariableFromEditor(variableId: string) {
    if (!editor) return;

    const variable = variables.find((item) => String(item.id) === variableId);

    const isConditional = variable?.variableType === "conditional";
    const conditionalId = `conditional.${variableId}`;

    const ranges: {
      from: number;
      to: number;
    }[] = [];

    editor.state.doc.descendants((node, pos) => {
      let shouldRemove = false;

      if (isConditional) {
        const hasConditionalMark = node.marks.some(
          (mark) =>
            mark.type.name === "conditionalVariable" &&
            mark.attrs.variableId === conditionalId,
        );

        const hasConditionalAttribute =
          node.type.name === "contractVariable" &&
          Array.isArray(node.attrs.conditionalVariables) &&
          node.attrs.conditionalVariables.includes(conditionalId);

        shouldRemove = hasConditionalMark || hasConditionalAttribute;
      } else {
        if (node.type.name !== "contractVariable") return;

        const [context, nodeId] = String(node.attrs.variableId ?? "").split(
          ".",
        );

        shouldRemove =
          nodeId === variableId &&
          (context === "seller" || context === "buyer");
      }

      if (!shouldRemove) return;

      const from = pos;
      const to = pos + node.nodeSize;

      const previous = ranges[ranges.length - 1];

      if (previous && from <= previous.to) {
        previous.to = Math.max(previous.to, to);
      } else {
        ranges.push({ from, to });
      }
    });

    if (ranges.length === 0) return;

    const tr = editor.state.tr;

    for (const range of [...ranges].reverse()) {
      tr.delete(range.from, range.to);
    }

    tr.setMeta(conditionalProtectionKey, "remove-conditional");

    if (tr.docChanged) {
      editor.view.dispatch(tr.scrollIntoView());
    }
  }

  async function handleDeleteVariable(variableId: string) {
    if (!token || !editor) return;

    if (props.contractId === null) {
      setError("Salve o contrato antes de remover variáveis.");
      return;
    }

    const context =
      props.mode === "template"
        ? { templateId: props.contractId }
        : { generatedContractId: props.contractId };

    try {
      setError("");
      removeVariableFromEditor(variableId);

      const saved = await handleSaveContract(contractId);
      if (!saved) return;

      const params = new URLSearchParams({
        ...(props.mode === "template"
          ? { templateId: String(context.templateId) }
          : {
              generatedContractId: String(context.generatedContractId),
            }),
      });

      const res = await fetch(
        `${API}/variables/${variableId}?${params.toString()}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await res.json();

      if (!res.ok) throw new Error(data?.error || "Erro ao remover variável.");

      await fetchVariable();

      setSelectedVariableId((prev) =>
        prev === String(variableId) ? "" : prev,
      );
    } catch (err) {
      console.error("Erro ao remover variável:", err);

      setError(
        err instanceof Error ? err.message : "Erro ao remover variável.",
      );
    }
  }

  async function handleSaveContract(
    contractId: number | null,
  ): Promise<boolean> {
    setSuccess("");
    if (loading) return false;
    setLoading(true);

    if (!iCanSave) {
      setError(
        contractId !== null
          ? "Você não tem permissão de editar este contrato. Solicite acesso ao administrador da empresa."
          : "Você não tem permissão para criar este contrato. Solicite acesso ao administrador da empresa.",
      );

      return false;
    }

    if (!editor) {
      console.error("[SAVE] Editor indisponível.");
      return false;
    }

    if (!token) {
      console.error("[SAVE] Token indisponível.");
      return false;
    }

    if (!name.trim()) {
      console.error("[SAVE] Nome do contrato vazio.");
      setError("Escolha um nome para o contrato.");
      return false;
    }

    try {
      const content = editor.getJSON();

      const resource =
        props.mode === "generated" ? "generatedContract" : "contractTemplate";

      const payload =
        props.mode === "generated"
          ? {
              name: name.trim(),
              content,
              pageMargins,
              allowedUserIds: sharedWithUserIds,
              ...(contractId === null ? { templateId: props.templateId } : {}),
              dealId: props.dealId,
              sellerType,
              buyerType,
              status,
            }
          : {
              name: name.trim(),
              content,
              pageMargins,
              allowedUserIds: sharedWithUserIds,
            };

      const requestBody = JSON.stringify(payload);
      const requestSize = new TextEncoder().encode(requestBody).byteLength;
      if (requestSize > 768 * 1024) {
        const sizeInMB = (requestSize / 1024).toFixed(2);
        setError(
          `Seu arquivo está com ${sizeInMB} MB e ultrapassa o limite permitido de 768kb.`,
        );

        return false;
      }

      const url = `${API}/${resource}${contractId !== null ? `/${contractId}` : ""}`;

      const res = await fetch(url, {
        method: contractId !== null ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data?.error || "Erro ao salvar contrato.");

      const savedId = data.id ?? contractId;

      if (savedId === null)
        throw new Error("O servidor não retornou o ID do contrato.");

      savedContentRef.current = JSON.stringify(content);

      savedMetadataRef.current = JSON.stringify({
        name: payload.name,
        pageMargins,

        ...(props.mode === "generated"
          ? {
              status,
              sellerType,
              buyerType,
              allowedUserIds: [...sharedWithUserIds].sort((a, b) => a - b),
            }
          : {
              allowedUserIds: [...sharedWithUserIds].sort((a, b) => a - b),
            }),
      });

      setHasUnsavedChanges(false);

      try {
        if (props.mode === "generated") {
          await props.onSaved({
            ...data,
            id: savedId,
            name: data.name ?? payload.name,
            content: data.content ?? content,
            pageMargins: data.pageMargins ?? pageMargins,
            allowedUserIds: data.allowedUserIds ?? sharedWithUserIds,
          });
        } else {
          await props.onSaved({
            id: savedId,
            name: data.name ?? payload.name,
            content: data.content ?? content,
            pageMargins: data.pageMargins ?? pageMargins,
            allowedUserIds: data.allowedUserIds ?? sharedWithUserIds,
            creator: data.creator ?? null,
            updater: data.updater ?? null,
            createdAt: data.createdAt ?? new Date().toISOString(),
            updatedAt: data.updatedAt ?? new Date().toISOString(),
          });
        }
      } catch (callbackError) {
        setSuccess("");
        console.error(
          "Contrato salvo, mas houve um erro ao atualizar o componente pai:",
          callbackError,
        );
      }

      setError("");
      setSuccess("Contrato salvo com sucesso!");
      setLoading(false);

      return true;
    } catch (err) {
      console.error("Erro ao salvar contrato:", err);

      setError(err instanceof Error ? err.message : "Erro ao salvar contrato.");
      setLoading(false);
      return false;
    }
  }

  async function handleDeleteContract(contractId: number) {
    if (!token) return;
    if (loading) return;
    setLoading(true);

    if (!iCanDelete) {
      setError(
        "Você não tem permissão de apagar este contrato. Solicite acesso ao administrador da empresa.",
      );

      return false;
    }

    try {
      const resource =
        props.mode === "generated" ? "generatedContract" : "contractTemplate";

      const res = await fetch(`${API}/${resource}/${contractId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "Erro ao apagar contrato.");
      }

      onDeleted(contractId);
      setError("");
      setLoading(false);
      onBack();
    } catch (err) {
      console.error("Erro ao apagar contrato:", err);
      setLoading(false);
      setError(err instanceof Error ? err.message : "Erro ao apagar contrato.");
    }
  }

  function updatePageMargins(
    changes: Partial<Pick<PageMargins, "top" | "bottom">>,
  ) {
    const nextMargins = {
      ...pageMarginsRef.current,
      ...changes,
    };

    pageMarginsRef.current = nextMargins;

    setPageMargins(nextMargins);

    editor?.commands.updateMargins({
      ...nextMargins,
      left: isMobile ? 0 : nextMargins.left,
      right: isMobile ? 0 : nextMargins.right,
    });
  }

  const partyVariableOptions = variables
    .filter((variable) => variable.variableType === "party")
    .map((variable) => ({
      value: String(variable.id),
      label: variable.label,
      description: getVariableDescription(variable, personContext),
    }));

  const editorWorkspaceRef = useRef<HTMLDivElement>(null);

  const variablesRef = useRef<ContractVariableData[]>([]);
  const variablesPanelRef = useRef<HTMLDivElement>(null);
  const variablesButtonRef = useRef<HTMLButtonElement>(null);
  const savedContentRef = useRef<string>("");
  const contentInitializedRef = useRef(false);
  const pendingNavigationRef = useRef<(() => void) | null>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const pageMarginsRef = useRef<PageMargins>(initialPageMargins);
  const conditionalSectionRef = useRef<HTMLDivElement>(null);
  const editorViewportRef = useRef<HTMLDivElement>(null);
  const editorCanvasRef = useRef<HTMLDivElement>(null);
  const partyInsertionRef = useRef<{
    from: number;
    to: number;
    fontSize: string;
  } | null>(null);

  const conditionalSelectionRef = useRef<{
    from: number;
    to: number;
    text: string;
    content: {
      content: JSONContent[];
      openStart: number;
      openEnd: number;
    };
  } | null>(null);

  const lastTextSelectionRef = useRef<{
    from: number;
    to: number;
  } | null>(null);

  const savedMetadataRef = useRef(
    JSON.stringify({
      name: (contractName ?? "").trim(),
      pageMargins: initialPageMargins,
      allowedUserIds: [...(props.allowedUserIds ?? [])].sort((a, b) => a - b),
      ...(props.mode === "generated" && {
        status: props.status,
        sellerType: props.sellerType,
        buyerType: props.buyerType,
      }),
    }),
  );

  const canCreateVariable =
    newVariableName.trim() !== "" &&
    (variableType === "party"
      ? Object.values(partyValues.buyer).every(
          (value) => value.trim() !== "",
        ) &&
        Object.values(partyValues.seller).every((value) => value.trim() !== "")
      : Boolean(conditionalSelectionRef.current?.text.trim()));

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      TextStyleKit,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),

      ParagraphIndent,

      ContractVariable,
      ConditionalVariable,

      PaginationPlus.configure({
        pageWidth: PAGE_WIDTH,
        pageHeight: PAGE_HEIGHT,
        pageGap: PAGE_GAP,

        pageGapBorderSize: 1,
        pageGapBorderColor: "var(--primaryColor)",
        pageBreakBackground: "var(--mainBg)",

        marginTop: initialPageMargins.top,
        marginBottom: initialPageMargins.bottom,
        marginLeft: initialPageMargins.left,
        marginRight: initialPageMargins.right,

        contentMarginTop: 0,
        contentMarginBottom: 0,

        footerRight: "",
      }),
    ],
    content: "",
    editorProps: {
      handleDOMEvents: {
        dblclick: (view, event) => {
          const mouseEvent = event as MouseEvent;

          const result = view.posAtCoords({
            left: mouseEvent.clientX,
            top: mouseEvent.clientY,
          });

          if (!result) return false;

          const { doc } = view.state;
          const $pos = doc.resolve(result.pos);

          const positions = [
            result.inside,
            result.pos,
            $pos.nodeBefore ? result.pos - $pos.nodeBefore.nodeSize : -1,
          ];

          let variablePos = -1;

          for (const pos of positions) {
            if (pos < 0) continue;

            const node = doc.nodeAt(pos);

            if (node?.type.name !== "contractVariable") continue;

            const context = String(node.attrs.variableId ?? "").split(".")[0];

            if (context !== "seller" && context !== "buyer") continue;

            variablePos = pos;
            break;
          }

          if (variablePos === -1) return false;

          const node = doc.nodeAt(variablePos);

          if (!node || !node.isInline) return false;

          const from = variablePos;
          const to = from + node.nodeSize;

          const selection = TextSelection.create(doc, from, to);

          event.preventDefault();

          view.dispatch(view.state.tr.setSelection(selection).scrollIntoView());

          view.focus();

          return true;
        },
      },
    },
  });

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) {
        return {
          bold: false,
          italic: false,
          underline: false,
          fontSize: "12px",
          color: "#141519",
          conditionalState: "",
          indentLeft: 0,
          indentRight: 0,
          firstLineIndent: 0,
        };
      }

      const { selection, doc } = editor.state;

      const enabledConditionalIds = new Set<string>();

      doc.descendants((node) => {
        if (!node.isText && node.type.name !== "contractVariable") {
          return;
        }

        const mark = node.marks.find(
          (item) =>
            item.type.name === "conditionalVariable" &&
            item.attrs.enabled === true,
        );

        if (mark?.attrs.variableId) {
          enabledConditionalIds.add(String(mark.attrs.variableId));
        }
      });

      const fontSizes = new Set<string>();
      const paragraphAttrs = editor.getAttributes("paragraph");

      if (selection.empty) {
        fontSizes.add(editor.getAttributes("textStyle").fontSize ?? "12px");
      } else {
        doc.nodesBetween(selection.from, selection.to, (node) => {
          if (!node.isInline) return;

          const textStyle = node.marks.find(
            (mark) => mark.type.name === "textStyle",
          );

          fontSizes.add(textStyle?.attrs.fontSize ?? "12px");
        });
      }

      return {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),

        fontSize: fontSizes.size > 1 ? "" : ([...fontSizes][0] ?? "12px"),
        color: editor.getAttributes("textStyle").color ?? "#141519",

        conditionalState: [...enabledConditionalIds].sort().join("|"),

        indentLeft: Number(paragraphAttrs.indentLeft ?? 0),
        indentRight: Number(paragraphAttrs.indentRight ?? 0),
        firstLineIndent: Number(paragraphAttrs.firstLineIndent ?? 0),
      };
    },
  });

  const fetchVariable = useCallback(async () => {
    if (!token) return;

    if (!variableContextQuery) {
      setVariables([]);
      return;
    }

    try {
      const res = await fetch(`${API}/variables?${variableContextQuery}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Erro ao buscar variáveis");
        return;
      }

      setError("");
      setVariables(data);
    } catch (err) {
      console.error(err);
    }
  }, [token, variableContextQuery]);

  const createVariable = useCallback(async () => {
    if (!token) return;

    const isEditing = editingVariableId !== null;
    if (!isEditing && props.contractId === null) {
      setError(
        props.mode === "template"
          ? "Salve o modelo antes de criar variáveis."
          : "Salve o contrato padrão antes de criar variáveis particulares.",
      );
      return;
    }
    setError("");

    const label = newVariableName.trim();

    if (!label) {
      setError("Informe o nome da variável.");
      return;
    }

    let options: string[];

    if (variableType === "party") {
      options = [
        ...Object.values(partyValues.seller).map((value) => value.trim()),
        ...Object.values(partyValues.buyer).map((value) => value.trim()),
      ];

      if (options.some((option) => !option)) {
        setError("Preencha todas as opções antes de continuar.");
        return;
      }
    } else {
      const selectedText = conditionalText.trim();
      if (!selectedText) {
        setError("Selecione um trecho do contrato primeiro.");
        return;
      }

      options = [selectedText];
    }

    const conditionalSelection =
      variableType === "conditional" ? conditionalSelectionRef.current : null;

    const conditionalContent =
      variableType === "conditional" && conditionalSelection
        ? buildConditionalContent(
            conditionalText.trim(),
            conditionalSelection.content,
          )
        : undefined;

    const variableOwner =
      props.mode === "template"
        ? { templateId: props.contractId }
        : { generatedContractId: props.contractId };

    const payload = isEditing
      ? {
          label,
          options,
          ...(conditionalContent ? { content: conditionalContent } : {}),
        }
      : {
          label,
          variableType,
          options,
          ...variableOwner,
          ...(conditionalContent ? { content: conditionalContent } : {}),
        };

    try {
      const res = await fetch(
        isEditing
          ? `${API}/variables/${editingVariableId}`
          : `${API}/variables`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Erro ao criar variável.");
        return;
      }

      if (variableType === "conditional" && !isEditing) {
        const selection = conditionalSelectionRef.current;

        if (!editor || !selection || !data.id || !conditionalContent) {
          setError("Não foi possível aplicar a variável ao texto.");
          return;
        }

        const conditionalId = `conditional.${data.id}`;

        const content = addConditionalToContent(
          conditionalContent.content,
          conditionalId,
          label,
        );

        const fragment = Fragment.fromJSON(editor.schema, content);

        const slice = new Slice(
          fragment,
          conditionalContent.openStart,
          conditionalContent.openEnd,
        );

        const tr = editor.state.tr.replaceRange(
          selection.from,
          selection.to,
          slice,
        );

        const cursorPosition = tr.mapping.map(selection.from, 1);

        const cursorSelection = TextSelection.near(
          tr.doc.resolve(cursorPosition),
          1,
        );

        tr.setSelection(cursorSelection);

        tr.setStoredMarks(
          cursorSelection.$from
            .marks()
            .filter((mark) => mark.type.name !== "conditionalVariable"),
        );

        editor.view.dispatch(tr.scrollIntoView());
        editor.view.focus();

        conditionalSelectionRef.current = null;
      }

      if (isEditing) {
        const updatedVariable = data as ContractVariableData;

        const nextVariables = variables.map((variable) =>
          String(variable.id) === editingVariableId
            ? updatedVariable
            : variable,
        );

        setVariables(nextVariables);

        if (updatedVariable.variableType === "conditional") {
          refreshConditionalVariableContent(updatedVariable);
        } else {
          refreshVariables("seller", sellerType, nextVariables);
          refreshVariables("buyer", buyerType, nextVariables);
        }
      } else await fetchVariable();

      if (variableType === "conditional")
        await handleSaveContract(props.contractId);

      const savedVariableId = String(data.id ?? editingVariableId ?? "");
      resetVariables();

      if (variableType === "party") {
        setSelectedVariableId(savedVariableId);
        setIsOpenVariables(true);
      }
    } catch (err) {
      console.error(err);
      setError("Erro ao conectar com o servidor.");
    }
  }, [
    token,
    editor,
    newVariableName,
    variableType,
    partyValues,
    fetchVariable,
    editingVariableId,
    variables,
    sellerType,
    buyerType,
    props.contractId,
    props.mode,
    conditionalText,
    handleSaveContract,
  ]);

  useEffect(() => {
    if (isLoading || !token) return;

    async function loadUsers() {
      try {
        const res = await fetch(`${API}/users/contract-access`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Erro ao buscar usuários");
        const data = await res.json();
        setCompanyUsers(data || []);
      } catch (err) {
        console.error(err);
      }
    }

    loadUsers();
  }, [token, isLoading, API]);

  useEffect(() => {
    if (!success) return;

    successRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [success]);

  useEffect(() => {
    if (!error) return;

    errorRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [error]);

  useEffect(() => {
    variablesRef.current = variables;
  }, [variables]);

  useEffect(() => {
    if (!editor) return;

    editor.commands.updateMargins({
      ...pageMargins,
      left: isMobile ? 0 : pageMargins.left,
      right: isMobile ? 0 : pageMargins.right,
    });
  }, [editor, pageMargins, isMobile]);

  useEffect(() => {
    if (!editor) return;

    const updateUnsavedChanges = () => {
      if (!contentInitializedRef.current) return;

      const currentContent = JSON.stringify(editor.getJSON());

      const currentMetadata = JSON.stringify({
        name: name.trim(),
        pageMargins,
        allowedUserIds: [...sharedWithUserIds].sort((a, b) => a - b),

        ...(props.mode === "generated" && {
          status,
          sellerType,
          buyerType,
        }),
      });

      const contentChanged = currentContent !== savedContentRef.current;

      const metadataChanged = currentMetadata !== savedMetadataRef.current;

      setHasUnsavedChanges(contentChanged || metadataChanged);
    };

    editor.on("update", updateUnsavedChanges);

    updateUnsavedChanges();

    return () => {
      editor.off("update", updateUnsavedChanges);
    };
  }, [
    editor,
    name,
    status,
    sellerType,
    buyerType,
    pageMargins,
    sharedWithUserIds,
    props.mode,
  ]);

  useEffect(() => {
    const nextName = contractName ?? "";

    const nextMargins: PageMargins = {
      ...DEFAULT_PAGE_MARGINS,
      ...(props.pageMargins ?? {}),
    };

    const nextAllowedUserIds = [...(props.allowedUserIds ?? [])];

    setName(nextName);
    setPageMargins(nextMargins);
    setSharedWithUserIds(nextAllowedUserIds);

    pageMarginsRef.current = nextMargins;

    savedMetadataRef.current = JSON.stringify({
      name: nextName.trim(),
      pageMargins: nextMargins,
      allowedUserIds: [...nextAllowedUserIds].sort((a, b) => a - b),

      ...(props.mode === "generated" && {
        status: generatedStatus,
        sellerType: generatedSellerType,
        buyerType: generatedBuyerType,
      }),
    });
  }, [
    contractId,
    contractName,
    props.pageMargins,
    props.mode,
    props.allowedUserIds,
    generatedStatus,
    generatedSellerType,
    generatedBuyerType,
  ]);

  useEffect(() => {
    if (!editor) return;

    const updateSelection = () => {
      const { from, to } = editor.state.selection;

      setHasTextSelection(from !== to);

      if (from !== to) {
        lastTextSelectionRef.current = { from, to };
      }
    };

    editor.on("selectionUpdate", updateSelection);

    updateSelection();

    return () => {
      editor.off("selectionUpdate", updateSelection);
    };
  }, [editor]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    function handleInternalNavigation(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;

      if (!(target instanceof Element)) return;

      const link = target.closest("a[href]") as HTMLAnchorElement | null;

      if (!link) return;

      if (link.target && link.target !== "_self") return;

      if (link.hasAttribute("download")) return;

      const destination = new URL(link.href, window.location.href);

      if (destination.origin !== window.location.origin) return;

      if (destination.href === window.location.href) return;

      event.preventDefault();

      pendingNavigationRef.current = () => {
        router.push(
          `${destination.pathname}${destination.search}${destination.hash}`,
        );
      };

      setShowUnsavedWarning(true);
    }

    document.addEventListener("click", handleInternalNavigation, true);

    return () => {
      document.removeEventListener("click", handleInternalNavigation, true);
    };
  }, [hasUnsavedChanges, router]);

  useEffect(() => {
    if (!isOpenVariables && !isOpenCreateVariables) return;

    function updatePosition() {
      const button = variablesButtonRef.current;

      if (!button) return;

      const rect = button.getBoundingClientRect();

      setCardPosition({
        top: rect.bottom + 3,
      });
    }

    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpenVariables, isOpenCreateVariables]);

  useEffect(() => {
    if (isLoading) return;

    if (!token) {
      router.push("/login");
    }

    fetchVariable();
  }, [isLoading, token, fetchVariable, router]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      const clickedInsidePanel = variablesPanelRef.current?.contains(target);

      const clickedInsideConditional =
        conditionalSectionRef.current?.contains(target);

      const clickedOpenButton = variablesButtonRef.current?.contains(target);

      if (
        !clickedInsidePanel &&
        !clickedInsideConditional &&
        !clickedOpenButton
      ) {
        resetVariables();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!editor) return;

    let cancelled = false;

    const nextContent: JSONContent = contractContent ?? {
      type: "doc",
      content: [{ type: "paragraph" }],
    };

    queueMicrotask(() => {
      if (cancelled || editor.isDestroyed) return;

      const currentContent = JSON.stringify(editor.getJSON());
      const incomingContent = JSON.stringify(nextContent);

      if (currentContent !== incomingContent) {
        editor.commands.setContent(nextContent, {
          emitUpdate: false,
        });
      }

      savedContentRef.current = JSON.stringify(editor.getJSON());

      contentInitializedRef.current = true;

      setHasUnsavedChanges(false);
    });

    return () => {
      cancelled = true;
    };
  }, [editor, contractContent]);

  useEffect(() => {
    if (!editor) return;

    let frameId = 0;

    function updateVerticalRuler() {
      if (!editor) return;
      cancelAnimationFrame(frameId);

      frameId = requestAnimationFrame(() => {
        if (editor.isDestroyed) return;

        const workspace = editorWorkspaceRef.current;
        if (!workspace) return;

        try {
          const { from } = editor.state.selection;
          const cursorRect = editor.view.coordsAtPos(from);

          const workspaceRect = workspace.getBoundingClientRect();

          const gaps = Array.from(
            workspace.querySelectorAll<HTMLElement>(".rm-pagination-gap"),
          )
            .map((gap) => gap.getBoundingClientRect())
            .filter((rect) => rect.height > 0)
            .sort((a, b) => a.top - b.top);

          let activePageTop = editor.view.dom.getBoundingClientRect().top;

          for (const gap of gaps) {
            if (cursorRect.top >= gap.bottom - 1) {
              activePageTop = gap.bottom;
            } else {
              break;
            }
          }

          const nextTop = activePageTop - workspaceRect.top;

          setVerticalRulerTop((previous) =>
            Math.abs(previous - nextTop) > 0.5 ? nextTop : previous,
          );
        } catch (error) {
          console.error("Erro ao atualizar régua vertical:", error);
        }
      });
    }

    editor.on("selectionUpdate", updateVerticalRuler);
    editor.on("update", updateVerticalRuler);

    const observer = new MutationObserver(updateVerticalRuler);

    observer.observe(editor.view.dom, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style"],
    });

    window.addEventListener("resize", updateVerticalRuler);
    window.addEventListener("scroll", updateVerticalRuler, true);

    updateVerticalRuler();

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();

      editor.off("selectionUpdate", updateVerticalRuler);
      editor.off("update", updateVerticalRuler);

      window.removeEventListener("resize", updateVerticalRuler);
      window.removeEventListener("scroll", updateVerticalRuler, true);
    };
  }, [editor]);

  useEffect(() => {
    if (!adminUser) return;

    setSharedWithUserIds((prev) =>
      prev.includes(adminUser.id) ? prev : [...prev, adminUser.id],
    );
  }, [adminUser?.id]);

  useEffect(() => {
    const viewport = editorViewportRef.current;

    if (!viewport) return;

    const mediaQuery = window.matchMedia("(max-width: 768px)");

    function updateScale() {
      const mobile = mediaQuery.matches;

      setIsMobile(mobile);

      if (!mobile) {
        setEditorScale(1);
        return;
      }

      const viewportWidth = editorViewportRef.current?.clientWidth;

      if (!viewportWidth) return;

      const availableWidth = viewportWidth - 60;

      const scale = Math.min(1, availableWidth / PAGE_WIDTH);

      setEditorScale(Math.max(0.1, scale));
    }

    const observer = new ResizeObserver(updateScale);

    observer.observe(viewport);
    mediaQuery.addEventListener("change", updateScale);

    updateScale();

    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener("change", updateScale);
    };
  }, []);

  if (isLoading || !token || !editor) return null;

  return (
    <>
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={`glass ${styles.contractInfo}`}>
            <div className={styles.contractHeader}>
              <button
                type="button"
                onClick={() => {
                  if (hasUnsavedChanges) {
                    pendingNavigationRef.current = onBack;
                    setShowUnsavedWarning(true);
                    return;
                  }

                  onBack();
                }}
              >
                <IoReturnUpBackOutline />
                Voltar às pastas
              </button>

              {permissions.includes(
                props.mode === "generated"
                  ? "CONTRACT_DELETE"
                  : "CONTRACT_TEMPLATE_DELETE",
              ) &&
                contractId !== null && (
                  <button
                    type="button"
                    onClick={() => setShowDeleteWarning(true)}
                  >
                    <FaTrashAlt />
                    Apagar contrato
                  </button>
                )}
            </div>

            <input
              type="text"
              className={`form-base ${styles.formTitle}`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nome do contrato"
            />

            <p ref={errorRef} className="error" role="alert">
              {error}
            </p>

            <p ref={successRef} className="success" role="alert">
              {success}
            </p>

            {!success && !error && (
              <p>Ajuste os dados dos promitentes e da negociação abaixo</p>
            )}

            <div className={styles.personsInfos}>
              <div className={styles.personInfos}>
                <h4>Promitente</h4>
                <CustomSelect<PersonType>
                  options={PARTY_OPTIONS.seller}
                  value={
                    PARTY_OPTIONS.seller.find(
                      (option) => option.value === sellerType,
                    ) ?? null
                  }
                  onChange={(option) => {
                    if (!option) return;

                    setSellerType(option.value);
                    refreshVariables("seller", option.value);
                  }}
                />
              </div>

              <div className={styles.personInfos}>
                <h4>Promitente</h4>
                <CustomSelect<PersonType>
                  options={PARTY_OPTIONS.buyer}
                  value={
                    PARTY_OPTIONS.buyer.find(
                      (option) => option.value === buyerType,
                    ) ?? null
                  }
                  onChange={(option) => {
                    if (!option) return;

                    setBuyerType(option.value);
                    refreshVariables("buyer", option.value);
                  }}
                />
              </div>
            </div>
            <div className={styles.personsInfos}>
              <div className={styles.personInfos}>
                <h4>Status</h4>
                <CustomSelect<ContractStatus>
                  options={statusOptions}
                  value={
                    statusOptions.find((option) => option.value === status) ??
                    null
                  }
                  onChange={(option) => {
                    if (!option) return;
                    setStatus(option.value);
                  }}
                />
              </div>

              {companyUsers.length > 1 && (
                <div className={styles.sharedUsersSection}>
                  <div className={styles.sharedUsersHeader}>
                    <div>
                      <h4>
                        Quem pode{" "}
                        {props.mode === "template"
                          ? "utilizar este modelo?"
                          : "ter acesso a esse contrato?"}
                      </h4>

                      {props.mode === "template" ? (
                        <p>
                          Selecione os usuários da empresa que vão poder usar
                          esse modelo para criar contratos particulares.
                        </p>
                      ) : (
                        <p>
                          Selecione os usuários da empresa que poderão ver esse
                          contrato.
                        </p>
                      )}
                    </div>

                    <span className={`glass ${styles.sharedUsersCount}`}>
                      {sharedWithUserIds.length} de {companyUsers.length}{" "}
                      selecionados
                    </span>
                  </div>

                  <div className={styles.sharedUsersList}>
                    {companyUsers.map((user) => {
                      const isAdmin = user.role === "ADMIN";

                      const hasReadPermission =
                        props.mode === "generated"
                          ? user.canReadContracts
                          : user.canReadTemplates;

                      const isDisabled = isAdmin || !hasReadPermission;

                      const selected =
                        isAdmin ||
                        (hasReadPermission &&
                          sharedWithUserIds.includes(user.id));

                      const userName =
                        user.name?.trim() || `Usuário ${user.id}`;

                      const initials = userName
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase();

                      return (
                        <Tooltip
                          key={user.id}
                          label={
                            !hasReadPermission
                              ? "Peça ao admin acesso aos contratos em Configurações → Permissões."
                              : isAdmin
                                ? "O administrador sempre pode ver os contratos"
                                : userName
                          }
                        >
                          <label
                            className={`glass ${styles.sharedUserOption} ${
                              selected ? styles.sharedUserOptionSelected : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              disabled={isDisabled}
                              onChange={(e) => {
                                if (isDisabled) return;

                                setSharedWithUserIds((prev) =>
                                  e.target.checked
                                    ? [...prev, user.id]
                                    : prev.filter((id) => id !== user.id),
                                );
                              }}
                            />

                            <span
                              className={`glass ${styles.sharedUserAvatar}`}
                            >
                              {initials}
                            </span>

                            <span className={styles.sharedUserName}>
                              {userName}
                            </span>

                            <span className={styles.sharedUserIndicator} />
                          </label>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div
              ref={conditionalSectionRef}
              className={styles.conditionalSection}
            >
              <ConditionalVariableSection
                variables={variables}
                editingVariableId={editingVariableId}
                conditionalText={conditionalText}
                isOpenCreateConditional={isOpenCreateConditional}
                newVariableName={newVariableName}
                setNewVariableName={setNewVariableName}
                isConditionalVariableEnabled={(id) =>
                  toolbarState?.conditionalState
                    ?.split("|")
                    .includes(`conditional.${id}`) ?? false
                }
                toggleConditionalVariable={toggleConditionalVariable}
                editConditionalVariable={editConditionalVariable}
                setConditionalText={setConditionalText}
                createVariable={createVariable}
                resetVariables={resetVariables}
                setVariableToDelete={setVariableToDelete}
              />
            </div>

            {props.contractId !== null && (
              <div className={styles.footer}>
                <p>
                  Criado por: <span>{props.createdBy}</span> em{" "}
                  {new Date(props.createdAt).toLocaleString("pt-BR")}
                </p>

                <p>
                  Última edição: <span>{props.updatedBy}</span> em{" "}
                  {new Date(props.updatedAt).toLocaleString("pt-BR")}
                </p>
              </div>
            )}
          </div>

          <div className={styles.word}>
            <ContractToolbar
              editor={editor}
              iCanSave={iCanSave}
              variablesButtonRef={variablesButtonRef}
              toolbarState={toolbarState}
              pageWidth={PAGE_WIDTH}
              verticalRulerWidth={28}
              indentLeft={
                DEFAULT_PAGE_MARGINS.left + (toolbarState?.indentLeft ?? 0)
              }
              indentRight={
                DEFAULT_PAGE_MARGINS.right + (toolbarState?.indentRight ?? 0)
              }
              firstLineIndent={toolbarState?.firstLineIndent ?? 0}
              onRulerChange={(changes) => {
                const adjustedChanges = { ...changes };

                if (changes.indentLeft !== undefined) {
                  adjustedChanges.indentLeft = Math.max(
                    0,
                    changes.indentLeft - DEFAULT_PAGE_MARGINS.left,
                  );
                }

                if (changes.indentRight !== undefined) {
                  adjustedChanges.indentRight = Math.max(
                    0,
                    changes.indentRight - DEFAULT_PAGE_MARGINS.right,
                  );
                }

                editor.commands.setParagraphIndent(adjustedChanges);
              }}
              hasTextSelection={hasTextSelection}
              hasUnsavedChanges={hasUnsavedChanges}
              onResetFormatting={() =>
                resetTextFormatting(
                  editor,
                  variables,
                  sellerType,
                  buyerType,
                  setError,
                )
              }
              onApplyTextTransform={(transform) =>
                applyTextTransform(editor, transform, setError)
              }
              onOpenVariables={openVariablesPanel}
              onOpenConditional={openCreateConditionalVariable}
              onSave={() => handleSaveContract(contractId)}
            />

            <div ref={editorViewportRef} className={styles.editorViewport}>
              <div ref={editorWorkspaceRef} className={styles.editorWorkspace}>
                <div
                  className={styles.verticalRulerColumn}
                  style={{
                    top: `${verticalRulerTop}px`,
                  }}
                >
                  <VerticalRuler
                    height={PAGE_HEIGHT}
                    marginTop={pageMargins.top}
                    marginBottom={pageMargins.bottom}
                    onChange={updatePageMargins}
                  />
                </div>

                <div
                  ref={editorCanvasRef}
                  className={styles.editorCanvas}
                  style={{ zoom: editorScale }}
                >
                  <div
                    className={styles.editorContainer}
                    onMouseDownCapture={(event) => {
                      if (event.button !== 0) return;

                      const target = event.target as HTMLElement;

                      if (target.closest(".ProseMirror")) return;
                      if (target.closest(".page")) return;

                      const view = editor.view;
                      const rect = view.dom.getBoundingClientRect();

                      if (!rect.width || !rect.height) return;

                      const left = Math.max(
                        rect.left + 1,
                        Math.min(event.clientX, rect.right - 1),
                      );

                      const top = Math.max(
                        rect.top + 1,
                        Math.min(event.clientY, rect.bottom - 1),
                      );

                      const result = view.posAtCoords({ left, top });

                      if (!result) return;

                      event.preventDefault();

                      const selection = TextSelection.near(
                        view.state.doc.resolve(result.pos),
                        1,
                      );

                      view.dispatch(
                        view.state.tr.setSelection(selection).scrollIntoView(),
                      );

                      view.focus();
                    }}
                  >
                    <EditorContent editor={editor} className={styles.editor} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {isOpenVariables && (
            <PartyVariablePanel
              panelRef={variablesPanelRef}
              top={cardPosition.top}
              contextOptions={contextOptions}
              partyVariableOptions={partyVariableOptions}
              personContext={personContext}
              setPersonContext={setPersonContext}
              selectedVariableId={selectedVariableId}
              setSelectedVariableId={setSelectedVariableId}
              variables={variables}
              getVariableText={getVariableText}
              sellerType={sellerType}
              buyerType={buyerType}
              setIsOpenVariables={setIsOpenVariables}
              setIsOpenCreateVariables={setIsOpenCreateVariables}
              setIsOpenCreateConditional={setIsOpenCreateConditional}
              setVariableType={setVariableType}
              setNewVariableName={setNewVariableName}
              setVariableToDelete={setVariableToDelete}
              setEditingVariableId={setEditingVariableId}
              setPartyValues={setPartyValues}
              variableInsert={variableInsert}
            />
          )}

          {isOpenCreateVariables && (
            <CreatePartyVariablePanel
              panelRef={variablesPanelRef}
              top={cardPosition.top}
              newVariableName={newVariableName}
              setNewVariableName={setNewVariableName}
              partyValues={partyValues}
              setPartyValues={setPartyValues}
              canCreateVariable={canCreateVariable}
              createVariable={createVariable}
            />
          )}

          {showUnsavedWarning && (
            <WarningDeal
              message="O arquivo não foi salvo. Deseja salvar"
              name={name ? name : "este contrato"}
              cancelDelete={true}
              onClose={() => {
                pendingNavigationRef.current = null;
                setShowUnsavedWarning(false);
              }}
              onCancel={() => {
                const navigate = pendingNavigationRef.current;

                pendingNavigationRef.current = null;
                setShowUnsavedWarning(false);

                if (navigate) {
                  navigate();
                } else {
                  onBack();
                }
              }}
              onConfirm={async () => {
                const saved = await handleSaveContract(contractId);

                if (!saved) {
                  throw new Error("Não foi possível salvar o contrato.");
                }

                const navigate = pendingNavigationRef.current;

                pendingNavigationRef.current = null;
                setShowUnsavedWarning(false);

                if (navigate) {
                  navigate();
                } else {
                  onBack();
                }
              }}
            />
          )}

          {variableToDelete && (
            <WarningDeal
              message="Deseja realmente apagar a variável"
              name={variableToDelete.label}
              onClose={() => setVariableToDelete(null)}
              onConfirm={async () => {
                await handleDeleteVariable(variableToDelete.id);
                setVariableToDelete(null);
              }}
            />
          )}

          {showDeleteWarning && contractId !== null && (
            <WarningDeal
              message="Você tem certeza que deseja apagar"
              name={name ? name : "este contrato"}
              onClose={() => setShowDeleteWarning(false)}
              onConfirm={async () => {
                await handleDeleteContract(contractId);
              }}
            />
          )}
        </main>
      </div>

      <style>
        {`
          @page {
            size: A4;
            margin:
              ${pageMargins.top}px
              ${pageMargins.right}px
              ${pageMargins.bottom}px
              ${pageMargins.left}px;
          }
        `}
      </style>

      <div
        className={styles.printDocument}
        dangerouslySetInnerHTML={{
          __html: editor.getHTML(),
        }}
      />
    </>
  );
}
