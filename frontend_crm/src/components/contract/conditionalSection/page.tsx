"use client";

import type { ContractVariableData } from "@/types";

import { FaCircleCheck, FaCircleXmark } from "react-icons/fa6";
import { FaPen, FaTrashAlt } from "react-icons/fa";

import { HiVariable } from "react-icons/hi2";

import styles from "./page.module.css";
import Tooltip from "@/components/Tools/Tooltip/Tooltip";

interface Props {
  variables: ContractVariableData[];

  editingVariableId: string | null;
  conditionalText: string;

  isOpenCreateConditional: boolean;
  newVariableName: string;
  setNewVariableName: (value: string) => void;

  isConditionalVariableEnabled: (variableId: string) => boolean;
  toggleConditionalVariable: (variableId: string) => void;
  editConditionalVariable: (variable: ContractVariableData) => void;

  setConditionalText: (value: string) => void;

  createVariable: () => void;
  resetVariables: () => void;

  setVariableToDelete: (variable: { id: string; label: string } | null) => void;
}

export default function ConditionalVariableSection({
  variables,
  editingVariableId,
  conditionalText,

  isOpenCreateConditional,
  newVariableName,
  setNewVariableName,

  isConditionalVariableEnabled,
  toggleConditionalVariable,
  editConditionalVariable,
  setConditionalText,
  createVariable,
  resetVariables,
  setVariableToDelete,
}: Props) {
  const conditionalVariables = variables.filter(
    (variable) => variable.variableType === "conditional",
  );

  return (
    <div className={styles.conditionalSection}>
      <div className={styles.conditionalHeader}>
        <h4>Variáveis condicionais</h4>
        <p>Gerencie os trechos opcionais deste contrato.</p>
      </div>

      <div className={styles.conditionalList}>
        {conditionalVariables.map((variable) => {
          const id = String(variable.id);
          const isEditing = editingVariableId === id;
          const enabled = isConditionalVariableEnabled(id);

          return (
            <div
              key={id}
              className={`${styles.conditionalCard} ${
                !isEditing && styles.cursorPointer
              }`}
              onClick={() => {
                if (!isEditing) toggleConditionalVariable(id);
              }}
            >
              <div className={styles.conditionalCardContent}>
                <Tooltip label="Ativar ou desativar variável">
                  <button
                    type="button"
                    className={styles.conditionalToggle}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleConditionalVariable(id);
                    }}
                    aria-label={
                      enabled ? "Desativar variável" : "Ativar variável"
                    }
                    aria-pressed={enabled}
                  >
                    {enabled ? (
                      <FaCircleCheck className={styles.variableCheck} />
                    ) : (
                      <FaCircleXmark className={styles.variableMark} />
                    )}
                  </button>
                </Tooltip>

                <div className={styles.conditionalDescription}>
                  <strong>{variable.label}</strong>

                  {isEditing ? (
                    <input
                      type="text"
                      className={`form-base ${styles.conditionalInlineInput}`}
                      value={conditionalText}
                      onChange={(event) =>
                        setConditionalText(event.target.value)
                      }
                      autoFocus
                    />
                  ) : (
                    <p>{variable.options?.[0] || "Sem descrição disponível"}</p>
                  )}
                </div>
              </div>

              <div className={styles.conditionalActions}>
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      className={styles.saveConditional}
                      onClick={createVariable}
                      disabled={!conditionalText.trim()}
                      title="Salvar alterações"
                    >
                      <FaCircleCheck />
                    </button>

                    <button
                      type="button"
                      className={styles.deleteConditional}
                      onClick={resetVariables}
                      title="Cancelar edição"
                    >
                      <FaCircleXmark />
                    </button>
                  </>
                ) : (
                  <>
                    <Tooltip label="Editar">
                      <button
                        type="button"
                        className={styles.editConditional}
                        onClick={(event) => {
                          event.stopPropagation();
                          editConditionalVariable(variable);
                        }}
                        aria-label={`Editar ${variable.label}`}
                      >
                        <FaPen />
                      </button>
                    </Tooltip>

                    <Tooltip label="Excluir">
                      <button
                        type="button"
                        className={styles.deleteConditional}
                        onClick={(event) => {
                          event.stopPropagation();
                          setVariableToDelete({
                            id,
                            label: variable.label,
                          });
                        }}
                        aria-label={`Excluir ${variable.label}`}
                      >
                        <FaTrashAlt />
                      </button>
                    </Tooltip>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {conditionalVariables.length === 0 && (
          <div className={styles.emptyConditional}>
            <HiVariable />
            <p>Nenhuma variável condicional cadastrada.</p>
          </div>
        )}
      </div>

      {isOpenCreateConditional && (
        <div
          className={styles.conditionalForm}
          onClick={(event) => event.stopPropagation()}
        >
          <div className={styles.conditionalFormHeader}>
            <div>
              <h4>
                {editingVariableId
                  ? "Editar variável condicional"
                  : "Nova variável condicional"}
              </h4>

              <p>Defina o nome e o conteúdo que será controlado no contrato.</p>
            </div>
          </div>

          <div className={styles.conditionalFormFields}>
            <div className={styles.conditionalField}>
              <label htmlFor="conditionalName">Nome da variável</label>

              <input
                id="conditionalName"
                type="text"
                placeholder="Ex.: Imóvel financiado"
                className="form-base"
                value={newVariableName}
                maxLength={30}
                onChange={(event) => setNewVariableName(event.target.value)}
              />

              <span>{newVariableName.length}/30 caracteres</span>
            </div>

            <div className={styles.conditionalField}>
              <label htmlFor="conditionalText">Trecho do contrato</label>

              <textarea
                id="conditionalText"
                placeholder="Conteúdo da variável condicional..."
                className="form-base"
                value={conditionalText}
                onChange={(event) => {
                  const text = event.target.value;

                  setConditionalText(text);
                }}
              />

              <span>
                Esse texto será utilizado para atualizar o trecho correspondente
                no contrato.
              </span>
            </div>
          </div>

          <div className={styles.conditionalFormFooter}>
            <button
              type="button"
              className={styles.cancelConditional}
              onClick={resetVariables}
            >
              Cancelar
            </button>

            <button
              type="button"
              className={styles.saveConditional}
              onClick={createVariable}
              disabled={!newVariableName.trim() || !conditionalText.trim()}
            >
              {editingVariableId ? "Salvar alterações" : "Criar variável"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
