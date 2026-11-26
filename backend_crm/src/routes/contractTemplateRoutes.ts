import { Router, Request, Response } from "express";
import type { AuthenticatedRequest } from "../types/express";
import loginRequired from "../middlewares/loginRequired";

import {
  addContractTemplate,
  deleteContractTemplate,
  getContractTemplate,
  updateContractTemplate,
} from "../repositories/contractTemplateRepository";

const router = Router();

router.post(
  "/contractTemplate",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    const body = req.body;
    const { name, content, pageMargins } = body;

    if (typeof name !== "string" || !name.trim())
      return res.status(400).json({ error: "Informe o nome do contrato." });

    if (
      content === null ||
      typeof content !== "object" ||
      Array.isArray(content)
    )
      return res.status(400).json({
        error: "O conteúdo do contrato é inválido.",
      });

    if (
      pageMargins !== undefined &&
      (pageMargins === null ||
        typeof pageMargins !== "object" ||
        Array.isArray(pageMargins) ||
        !["top", "bottom", "left", "right"].every(
          (key) =>
            typeof (pageMargins as Record<string, unknown>)[key] === "number" &&
            Number.isFinite((pageMargins as Record<string, number>)[key]) &&
            (pageMargins as Record<string, number>)[key] >= 0,
        ) ||
        !Object.keys(pageMargins).every((key) =>
          ["top", "bottom", "left", "right"].includes(key),
        ))
    )
      return res.status(400).json({
        error: "As margens do contrato são inválidas.",
      });

    try {
      const newContract = await addContractTemplate(userId, body);

      return res.status(201).json(newContract);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao criar o contrato" });
    }
  },
);

router.get(
  "/contractTemplate",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    try {
      const contracts = await getContractTemplate(userId);

      return res.status(200).json(contracts);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao buscar o contrato" });
    }
  },
);

router.put(
  "/contractTemplate/:id",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0)
      return res.status(400).json({ error: "ID inválido." });

    const body = req.body;
    const { name, content, pageMargins } = body;

    if (name === undefined && content === undefined)
      return res.status(400).json({ error: "Nenhum campo foi informado." });

    if (name !== undefined && (typeof name !== "string" || !name.trim()))
      return res.status(400).json({ error: "Nome do contrato inválido." });

    if (
      pageMargins !== undefined &&
      (pageMargins === null ||
        typeof pageMargins !== "object" ||
        Array.isArray(pageMargins) ||
        !["top", "bottom", "left", "right"].every(
          (key) =>
            typeof (pageMargins as Record<string, unknown>)[key] === "number" &&
            Number.isFinite((pageMargins as Record<string, number>)[key]) &&
            (pageMargins as Record<string, number>)[key] >= 0,
        ) ||
        !Object.keys(pageMargins).every((key) =>
          ["top", "bottom", "left", "right"].includes(key),
        ))
    )
      return res.status(400).json({
        error: "As margens do contrato são inválidas.",
      });

    if (
      name === undefined &&
      content === undefined &&
      pageMargins === undefined
    )
      return res.status(400).json({ error: "Nenhum campo foi informado." });

    try {
      const updatedContract = await updateContractTemplate(id, body, userId);

      return res.status(200).json(updatedContract);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao atualizar o contrato" });
    }
  },
);

router.delete(
  "/contractTemplate/:id",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0)
      return res.status(400).json({ error: "ID inválido." });

    try {
      const deletedContract = await deleteContractTemplate(id, userId);

      return res.status(200).json(deletedContract);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao excluir o contrato" });
    }
  },
);

export default router;
