"use client";

import type { RefObject } from "react";

import styles from "./page.module.css";
import { PartyValues } from "@/types";
import { PARTY_OPTIONS } from "@/utils/contract/contractEditorHelpers";

interface Props {
  panelRef: RefObject<HTMLDivElement | null>;
  top: number;

  newVariableName: string;
  setNewVariableName: (value: string) => void;

  partyValues: PartyValues;
  setPartyValues: (
    value: PartyValues | ((prev: PartyValues) => PartyValues),
  ) => void;

  canCreateVariable: boolean;
  createVariable: () => void;
}

export default function CreatePartyVariablePanel({
  panelRef,
  top,
  newVariableName,
  setNewVariableName,
  partyValues,
  setPartyValues,
  canCreateVariable,
  createVariable,
}: Props) {
  return (
    <div
      ref={panelRef}
      className={`${styles.variablePanel} ${styles.createVariablePanel}`}
      style={{ top }}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <h3>Criar variáveis</h3>

      <div className={styles.variableLine}>
        <p>Nome da variável:</p>

        <input
          id="newVariableName"
          type="text"
          placeholder="Nomeie essa variável"
          className={`form-base ${styles.form}`}
          value={newVariableName}
          maxLength={23}
          onChange={(event) => setNewVariableName(event.target.value)}
        />
      </div>

      <div className={styles.titleCreateVariables}>
        <h4>Comprador</h4>
        <h4>Vendedor</h4>
      </div>

      <div className={styles.titleCreateVariables}>
        <div className={styles.createVariablesInputs}>
          {PARTY_OPTIONS.buyer.map((person) => (
            <div key={`buyer-${person.value}`}>
              <input
                id={`buyer-${person.value}`}
                type="text"
                placeholder={person.label}
                className={`form-base ${styles.form}`}
                value={partyValues.buyer[person.value] ?? ""}
                maxLength={35}
                onChange={(event) => {
                  setPartyValues((prev) => ({
                    ...prev,
                    buyer: {
                      ...prev.buyer,
                      [person.value]: event.target.value,
                    },
                  }));
                }}
              />
            </div>
          ))}
        </div>

        <div className={styles.createVariablesInputs}>
          {PARTY_OPTIONS.seller.map((person) => (
            <div key={`seller-${person.value}`}>
              <input
                id={`seller-${person.value}`}
                type="text"
                placeholder={person.label}
                className={`form-base ${styles.form}`}
                value={partyValues.seller[person.value] ?? ""}
                maxLength={35}
                onChange={(event) => {
                  setPartyValues((prev) => ({
                    ...prev,
                    seller: {
                      ...prev.seller,
                      [person.value]: event.target.value,
                    },
                  }));
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {canCreateVariable ? (
        <div>
          <button
            type="button"
            className={`${styles.variableBtn} ${styles.visibleBtn}`}
            onClick={createVariable}
          >
            Salvar
          </button>
        </div>
      ) : (
        <span>Por favor, preencha todas as opções.</span>
      )}
    </div>
  );
}
