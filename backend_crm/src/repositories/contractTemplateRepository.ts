import { prisma } from "../prisma-client";
import { Prisma } from "@prisma/client";
import { checkUserPermission } from "./rolePermissionRepository";

export async function addContractTemplate(
  userId: number,
  data: Prisma.ContractTemplateCreateInput,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      companyId: true,
      company: {
        select: {
          maxContractTemplates: true,
        },
      },
    },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canCreate = await checkUserPermission(
    userId,
    "CONTRACT_TEMPLATE_CREATE",
  );
  if (!canCreate) throw new Error("Você não tem permissão para criar modelos.");

  if (!data.name || data.name.trim().length === 0)
    throw new Error("Informe o nome do contrato.");

  if (
    !data.content ||
    typeof data.content !== "object" ||
    Array.isArray(data.content)
  )
    throw new Error("O conteúdo do contrato é inválido.");

  if (data.pageMargins !== undefined) {
    const margins = data.pageMargins as Record<string, unknown>;

    if (
      !margins ||
      typeof margins !== "object" ||
      !["top", "bottom", "left", "right"].every(
        (key) =>
          typeof margins[key] === "number" &&
          Number.isFinite(margins[key]) &&
          (margins[key] as number) >= 0,
      )
    )
      throw new Error("As margens do contrato são inválidas.");
  }

  if (data.allowedUserIds !== undefined && !Array.isArray(data.allowedUserIds))
    throw new Error("A lista de usuários permitidos é inválida.");

  const allowedUserIds = data.allowedUserIds ?? [];
  const uniqueIds = [...new Set(allowedUserIds)];

  const countContract = await prisma.contractTemplate.count({
    where: { companyId: user.companyId },
  });
  if (
    user.company.maxContractTemplates !== null &&
    countContract >= user.company.maxContractTemplates
  )
    throw new Error("Você atingiu o limite de modelos.");

  const users = await prisma.user.findMany({
    where: {
      id: { in: uniqueIds },
      companyId: user.companyId,
    },
    select: { id: true },
  });

  if (users.length !== uniqueIds.length)
    throw new Error("Algum usuários não pertence à empresa.");

  return prisma.contractTemplate.create({
    data: {
      ...data,
      name: data.name.trim(),
      allowedUserIds: [...new Set([...uniqueIds, userId])],
      company: {
        connect: { id: user.companyId },
      },
      creator: {
        connect: { id: userId },
      },
      updater: {
        connect: { id: userId },
      },
    },
  });
}

export async function getContractTemplate(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { companyId: true, role: true },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canRead = await checkUserPermission(userId, "CONTRACT_TEMPLATE_READ");
  if (!canRead) throw new Error("Você não tem permissão para ler modelos.");

  return prisma.contractTemplate.findMany({
    where: {
      companyId: user.companyId,
      ...(user.role !== "ADMIN" && {
        allowedUserIds: {
          has: userId,
        },
      }),
    },
    include: {
      creator: {
        select: {
          name: true,
        },
      },
      updater: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function updateContractTemplate(
  id: number,
  data: Prisma.ContractTemplateUncheckedUpdateInput,
  userId: number,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { companyId: true },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canUpdate = await checkUserPermission(
    userId,
    "CONTRACT_TEMPLATE_UPDATE",
  );
  if (!canUpdate)
    throw new Error("Você não tem permissão para atualizar modelos.");

  const contract = await prisma.contractTemplate.findFirst({
    where: {
      id,
      companyId: user.companyId,
    },
  });

  if (!contract) throw new Error("Modelo de contrato não encontrado.");

  if (
    data.name === undefined &&
    data.content === undefined &&
    data.pageMargins === undefined &&
    data.allowedUserIds === undefined
  )
    throw new Error("Nenhum campo válido foi informado.");

  if (
    data.name !== undefined &&
    (typeof data.name !== "string" || !data.name.trim())
  )
    throw new Error("Nome do contrato inválido.");

  if (
    data.content !== undefined &&
    (data.content === null ||
      typeof data.content !== "object" ||
      Array.isArray(data.content))
  )
    throw new Error("O conteúdo do contrato é inválido.");

  if (data.pageMargins !== undefined) {
    const margins = data.pageMargins as Record<string, unknown>;

    if (
      !margins ||
      typeof margins !== "object" ||
      !["top", "bottom", "left", "right"].every(
        (key) =>
          typeof margins[key] === "number" &&
          Number.isFinite(margins[key]) &&
          (margins[key] as number) >= 0,
      )
    )
      throw new Error("As margens do contrato são inválidas.");
  }

  let allowedUserIds = contract.allowedUserIds;

  if (data.allowedUserIds !== undefined) {
    const ids = data.allowedUserIds as number[];
    const uniqueIds = [...new Set(ids)];

    if (!uniqueIds.every((id) => Number.isInteger(id) && id > 0))
      throw new Error("Um ou mais IDs de usuários são inválidos.");

    const users = await prisma.user.findMany({
      where: {
        id: { in: uniqueIds },
        companyId: user.companyId,
      },
      select: { id: true },
    });

    if (users.length !== uniqueIds.length)
      throw new Error(
        "Um ou mais usuários selecionados não pertencem à empresa.",
      );

    allowedUserIds = [...new Set([...uniqueIds, userId])];
  }

  const updateData: Prisma.ContractTemplateUpdateInput = {
    ...(data.name !== undefined ? { name: String(data.name).trim() } : {}),
    ...(data.content !== undefined
      ? { content: data.content as Prisma.InputJsonValue }
      : {}),
    ...(data.pageMargins !== undefined
      ? { pageMargins: data.pageMargins as Prisma.InputJsonValue }
      : {}),
    ...(data.allowedUserIds !== undefined ? { allowedUserIds } : {}),
    updater: {
      connect: { id: userId },
    },
  };

  return prisma.contractTemplate.update({
    where: { id },
    data: updateData,
  });
}

export async function deleteContractTemplate(id: number, userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { companyId: true, role: true },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canDelete = await checkUserPermission(
    userId,
    "CONTRACT_TEMPLATE_DELETE",
  );
  if (!canDelete)
    throw new Error("Você não tem permissão para apagar modelos.");

  return prisma.$transaction(async (tx) => {
    const contract = await tx.contractTemplate.findFirst({
      where: {
        id,
        companyId: user.companyId,
        ...(user.role !== "ADMIN" && {
          allowedUserIds: {
            has: userId,
          },
        }),
      },
      select: {
        id: true,
        variables: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!contract) throw new Error("Modelo de contrato não encontrado.");

    const variableIds = contract.variables.map((variable) => variable.id);

    const deletedContract = await tx.contractTemplate.delete({
      where: {
        id: contract.id,
      },
    });

    if (variableIds.length > 0) {
      await tx.contractVariable.deleteMany({
        where: {
          id: {
            in: variableIds,
          },

          companyId: user.companyId,

          templates: {
            none: {},
          },

          generatedContracts: {
            none: {},
          },
        },
      });
    }

    return deletedContract;
  });
}
