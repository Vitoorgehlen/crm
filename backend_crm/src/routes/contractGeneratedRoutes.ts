import { Router, Request, Response } from "express";
import type { AuthenticatedRequest } from "../types/express";
import loginRequired from "../middlewares/loginRequired";

import {
  addGeneratedContract,
  deleteGeneratedContract,
  getGeneratedContract,
  updateGeneratedContract,
} from "../repositories/contractGeneratedRepository";

const router = Router();

router.post(
  "/generatedContract",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    const body = req.body;
    const {
      templateId,
      dealId,
      name,
      content,
      sellerType,
      buyerType,
      status,
      pageMargins,
      allowedUserIds,
    } = body;

    const parsedTemplateId = Number(templateId);

    if (
      templateId === null ||
      templateId === undefined ||
      templateId === "" ||
      !Number.isInteger(parsedTemplateId) ||
      parsedTemplateId <= 0
    )
      return res.status(400).json({ error: "Modelo inválido." });

    const parsedDealId =
      dealId === undefined || dealId === null || dealId === ""
        ? null
        : Number(dealId);

    if (
      parsedDealId !== null &&
      (!Number.isInteger(parsedDealId) || parsedDealId <= 0)
    )
      return res.status(400).json({ error: "Negócio inválido." });

    if (typeof name !== "string" || !name.trim())
      return res.status(400).json({ error: "Informe o nome do contrato." });

    if (
      content === null ||
      typeof content !== "object" ||
      Array.isArray(content)
    )
      return res.status(400).json({ error: "Conteúdo do contrato inválido." });

    if (sellerType === undefined || buyerType === undefined)
      return res.status(400).json({
        error: "Vendedor ou comprador inválidos.",
      });

    if (status === undefined)
      return res.status(400).json({ error: "Status do contrato inválido." });

    if (
      allowedUserIds !== undefined &&
      (!Array.isArray(allowedUserIds) ||
        !allowedUserIds.every(
          (id: unknown) => Number.isInteger(id) && (id as number) > 0,
        ))
    )
      return res.status(400).json({ error: "Lista de usuários inválida." });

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
      return res.status(400).json({ error: "Margens são inválidas." });

    try {
      const newContract = await addGeneratedContract(
        {
          templateId: parsedTemplateId,
          dealId: parsedDealId,
          name: name.trim(),
          content,
          ...(pageMargins !== undefined ? { pageMargins } : {}),
          ...(sellerType !== undefined ? { sellerType } : {}),
          ...(buyerType !== undefined ? { buyerType } : {}),
          ...(status !== undefined ? { status } : {}),
          ...(allowedUserIds !== undefined ? { allowedUserIds } : {}),
        },
        userId,
      );

      return res.status(201).json(newContract);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao criar o contrato" });
    }
  },
);

router.get(
  "/generatedContract",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    try {
      const contracts = await getGeneratedContract(userId);

      return res.status(200).json(contracts);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao buscar contratos." });
    }
  },
);

router.put(
  "/generatedContract/:id",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0)
      return res.status(400).json({ error: "ID inválido." });

    const body = req.body ?? {};

    const {
      name,
      content,
      dealId,
      templateId,
      sellerType,
      buyerType,
      status,
      pageMargins,
      allowedUserIds,
    } = body;

    if (name !== undefined && (typeof name !== "string" || !name.trim()))
      return res.status(400).json({ error: "Nome do contrato inválido." });

    if (
      content !== undefined &&
      (content === null ||
        typeof content !== "object" ||
        Array.isArray(content))
    )
      return res.status(400).json({
        error: "Conteúdo do contrato inválido.",
      });

    const hasDealId = Object.prototype.hasOwnProperty.call(body, "dealId");

    if (hasDealId && dealId !== null) {
      const parsedDealId = Number(dealId);

      if (dealId === "" || !Number.isInteger(parsedDealId) || parsedDealId <= 0)
        return res.status(400).json({ error: "Negócio inválido." });
    }

    const hasTemplateId = Object.prototype.hasOwnProperty.call(
      body,
      "templateId",
    );

    if (hasTemplateId && templateId !== null) {
      const parsedTemplateId = Number(templateId);

      if (
        templateId === "" ||
        !Number.isInteger(parsedTemplateId) ||
        parsedTemplateId <= 0
      )
        return res.status(400).json({ error: "Modelo inválido." });
    }

    if (
      allowedUserIds !== undefined &&
      (!Array.isArray(allowedUserIds) ||
        !allowedUserIds.every(
          (id: unknown) => Number.isInteger(id) && (id as number) > 0,
        ))
    )
      return res.status(400).json({ error: "Lista de usuários inválida." });

    if (sellerType === undefined || buyerType === undefined)
      return res.status(400).json({
        error: "Vendedor ou comprador inválidos.",
      });

    if (status === undefined)
      return res.status(400).json({
        error: "Status do contrato inválido.",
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
      return res.status(400).json({ error: "Margens são inválidas." });

    if (
      name === undefined &&
      content === undefined &&
      !hasDealId &&
      sellerType === undefined &&
      buyerType === undefined &&
      status === undefined &&
      pageMargins === undefined
    )
      return res.status(400).json({
        error: "Nenhum campo válido para atualização.",
      });

    const updatedData = {
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(content !== undefined ? { content } : {}),
      ...(hasDealId ? { dealId: dealId === null ? null : Number(dealId) } : {}),
      ...(hasTemplateId ? { templateId: Number(templateId) } : {}),
      ...(sellerType !== undefined ? { sellerType } : {}),
      ...(buyerType !== undefined ? { buyerType } : {}),
      ...(status !== undefined ? { status } : {}),
      ...(pageMargins !== undefined ? { pageMargins } : {}),
      ...(allowedUserIds !== undefined ? { allowedUserIds } : {}),
    };

    try {
      const updatedContract = await updateGeneratedContract(
        id,
        updatedData,
        userId,
      );

      return res.status(200).json(updatedContract);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao atualizar o contrato." });
    }
  },
);

router.delete(
  "/generatedContract/:id",
  loginRequired,
  async (req: Request, res: Response) => {
    const { user } = req as AuthenticatedRequest;
    const userId = user?.id;

    if (!userId) return res.status(400).json({ error: "Usuário inválido." });

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0)
      return res.status(400).json({ error: "ID inválido." });

    try {
      const deletedContract = await deleteGeneratedContract(id, userId);

      return res.status(200).json(deletedContract);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Erro ao excluir o contrato." });
    }
  },
);

export default router;
