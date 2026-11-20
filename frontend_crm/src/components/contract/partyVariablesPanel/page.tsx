"use client";

import type { RefObject } from "react";

import styles from "./page.module.css";
import type { ContractVariableData, PersonContext, PersonType } from "@/types";

import CustomSelect from "@/components/Tools/Select/CustomSelect";

interface Props {
  panelRef: RefObject<HTMLDivElement | null>;
  top: number;

  contextOptions: any[];
  partyVariableOptions: any[];

  personContext: PersonContext;
  setPersonContext: (value: PersonContext) => void;

  selectedVariableId: string;
  setSelectedVariableId: (value: string) => void;

  variables: ContractVariableData[];

  getVariableText: (
    variable: ContractVariableData,
    personContext: PersonContext,
    sellerType: PersonType,
    buyerType: PersonType,
  ) => string;

  sellerType: PersonType;
  buyerType: PersonType;

  setIsOpenVariables: (value: boolean) => void;
  setIsOpenCreateVariables: (value: boolean) => void;
  setIsOpenCreateConditional: (value: boolean) => void;

  setVariableType: (value: "party") => void;
  setNewVariableName: (value: string) => void;
  setVariableToDelete: (value: { id: string; label: string }) => void;

  setEditingVariableId: (value: string | null) => void;

  setPartyValues: (value: {
    seller: {
      SINGULAR_M: string;
      SINGULAR_F: string;
      PLURAL_M: string;
      PLURAL_F: string;
    };
    buyer: {
      SINGULAR_M: string;
      SINGULAR_F: string;
      PLURAL_M: string;
      PLURAL_F: string;
    };
  }) => void;

  variableInsert: (id: string) => void;
}

export default function PartyVariablePanel({
  panelRef,
  top,
  contextOptions,
  partyVariableOptions,
  personContext,
  setPersonContext,
  selectedVariableId,
  setSelectedVariableId,
  variables,
  getVariableText,
  sellerType,
  buyerType,
  setIsOpenVariables,
  setIsOpenCreateVariables,
  setIsOpenCreateConditional,
  setVariableType,
  setNewVariableName,
  setVariableToDelete,
  setEditingVariableId,
  setPartyValues,
  variableInsert,
}: Props) {
  const selectedVariable = variables.find(
    (item) => String(item.id) === selectedVariableId,
  );

  function handleCreate() {
    setSelectedVariableId("");
    setEditingVariableId(null);
    setVariableType("party");
    setNewVariableName("");

    setIsOpenVariables(false);
    setIsOpenCreateConditional(false);
    setIsOpenCreateVariables(true);
  }

  function handleDelete() {
    if (!selectedVariable) return;

    setVariableToDelete({
      id: selectedVariableId,
      label: selectedVariable.label,
    });

    setIsOpenVariables(false);
  }

  function handleEdit() {
    if (!selectedVariable || selectedVariable.variableType !== "party") return;

    const options = selectedVariable.options;

    setEditingVariableId(String(selectedVariable.id));
    setNewVariableName(selectedVariable.label);

    setPartyValues({
      seller: {
        SINGULAR_M: options[0] ?? "",
        SINGULAR_F: options[1] ?? "",
        PLURAL_M: options[2] ?? "",
        PLURAL_F: options[3] ?? "",
      },
      buyer: {
        SINGULAR_M: options[4] ?? "",
        SINGULAR_F: options[5] ?? "",
        PLURAL_M: options[6] ?? "",
        PLURAL_F: options[7] ?? "",
      },
    });

    setVariableType("party");
    setIsOpenCreateConditional(false);
    setIsOpenVariables(false);
    setIsOpenCreateVariables(true);
  }

  return (
    <div
      ref={panelRef}
      className={styles.variablePanel}
      style={{ top }}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <h3>Variáveis</h3>
      <div className={styles.variableLine}>
        <span>Atribuir a:</span>

        <CustomSelect<PersonContext>
          options={contextOptions}
          value={
            contextOptions.find((option) => option.value === personContext) ??
            null
          }
          onChange={(option) => {
            if (option) setPersonContext(option.value);
          }}
        />
      </div>
      <div className={styles.variableLine}>
        <span>Variável</span>

        <CustomSelect<string>
          options={partyVariableOptions}
          solidBg
          value={
            partyVariableOptions.find(
              (option) => option.value === selectedVariableId,
            ) ?? null
          }
          onChange={(option) => {
            if (option) setSelectedVariableId(option.value);
          }}
        />
      </div>
      <span className={styles.variableSpan}>
        {selectedVariable && (
          <>
            Prévia:{" "}
            <strong className={styles.variableBold}>
              {getVariableText(
                selectedVariable,
                personContext,
                sellerType,
                buyerType,
              )}
            </strong>
          </>
        )}
      </span>
      <div className={styles.variablesBtns}>
        {selectedVariableId === "" ? (
          <button
            type="button"
            className={`${styles.variableBtn} ${styles.createVariable}`}
            onClick={handleCreate}
          >
            + Criar nova
          </button>
        ) : (
          <>
            <button
              type="button"
              className={`${styles.variableBtn} ${styles.delBtn}`}
              onClick={handleDelete}
            >
              Excluir
            </button>

            <button
              type="button"
              className={`${styles.variableBtn} ${styles.visibleBtn}`}
              onClick={handleEdit}
            >
              Editar
            </button>
          </>
        )}

        <button
          type="button"
          className={`${styles.variableBtn} ${
            selectedVariableId !== "" ? styles.createVariable : ""
          }`}
          onClick={() => variableInsert(selectedVariableId)}
        >
          {selectedVariableId !== "" ? "Inserir" : "Inserir ao texto"}
        </button>
      </div>
    </div>
  );
}
