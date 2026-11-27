import { prisma } from "../prisma-client";
import { Prisma } from "@prisma/client";
import { checkUserPermission } from "./rolePermissionRepository";

export async function addGeneratedContract(
  data: Omit<
    Prisma.GeneratedContractCreateInput,
    "company" | "deal" | "template" | "creator" | "updater"
  > & {
    templateId: number;
    dealId?: number | null;
    allowedUserIds?: number[];
  },
  userId: number,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      companyId: true,
      company: {
        select: {
          maxContractGenerated: true,
        },
      },
    },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canCreate = await checkUserPermission(userId, "CONTRACT_CREATE");
  if (!canCreate)
    throw new Error("Você não tem permissão para criar contratos.");

  if (!Number.isInteger(data.templateId) || data.templateId <= 0)
    throw new Error("Selecione um modelo válido.");

  if (typeof data.name !== "string" || !data.name.trim())
    throw new Error("Informe o nome do contrato.");

  if (
    !data.content ||
    typeof data.content !== "object" ||
    Array.isArray(data.content)
  )
    throw new Error("O conteúdo do contrato é inválido.");

  return prisma.$transaction(async (tx) => {
    const countContract = await tx.generatedContract.count({
      where: { companyId: user.companyId },
    });
    if (
      user.company.maxContractGenerated !== null &&
      countContract >= user.company.maxContractGenerated
    )
      throw new Error("Você atingiu o limite de contratos.");

    const template = await tx.contractTemplate.findFirst({
      where: {
        id: data.templateId,
        companyId: user.companyId,
      },
      select: {
        id: true,
        pageMargins: true,
        variables: {
          select: { id: true },
        },
      },
    });

    if (!template) throw new Error("Modelo de contrato não encontrado.");

    if (data.dealId != null) {
      const deal = await tx.deal.findFirst({
        where: {
          id: data.dealId,
          companyId: user.companyId,
        },
        select: { id: true },
      });

      if (!deal) throw new Error("Negócio não encontrado.");
    }

    const status = data.status ?? "DRAFT";
    const now = new Date();

    if (
      data.allowedUserIds !== undefined &&
      !Array.isArray(data.allowedUserIds)
    )
      throw new Error("A lista de usuários permitidos é inválida.");

    const allowedUserIds = data.allowedUserIds ?? [];
    const uniqueIds = [...new Set(allowedUserIds)];

    const users = await prisma.user.findMany({
      where: {
        id: { in: uniqueIds },
        companyId: user.companyId,
      },
      select: { id: true },
    });

    if (users.length !== uniqueIds.length)
      throw new Error("Algum usuários não pertence à empresa.");

    const generated = await tx.generatedContract.create({
      data: {
        name: data.name.trim(),
        content: data.content,
        allowedUserIds: [...new Set([...uniqueIds, userId])],

        ...(data.pageMargins !== undefined
          ? { pageMargins: data.pageMargins }
          : template.pageMargins !== null
            ? {
                pageMargins: template.pageMargins as Prisma.InputJsonValue,
              }
            : {}),

        sellerType: data.sellerType ?? "SINGULAR_M",
        buyerType: data.buyerType ?? "SINGULAR_M",
        status,

        finalizedAt: status === "FINALIZED" || status === "SIGNED" ? now : null,

        signedAt: status === "SIGNED" ? now : null,

        company: { connect: { id: user.companyId } },

        template: { connect: { id: template.id } },

        ...(data.dealId != null
          ? { deal: { connect: { id: data.dealId } } }
          : {}),

        creator: { connect: { id: userId } },

        updater: { connect: { id: userId } },

        variables: {
          connect: template.variables.map((variable) => ({
            id: variable.id,
          })),
        },
      },

      include: {
        creator: { select: { name: true } },
        updater: { select: { name: true } },
        variables: true,
      },
    });

    return generated;
  });
}

export async function getGeneratedContract(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { companyId: true, role: true },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canRead = await checkUserPermission(userId, "CONTRACT_READ");
  if (!canRead) throw new Error("Você não tem permissão para ler contratos.");

  return prisma.generatedContract.findMany({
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
        select: { name: true },
      },
      updater: {
        select: { name: true },
      },

      variables: true,

      template: {
        select: {
          id: true,
          name: true,
        },
      },
    },

    orderBy: {
      updatedAt: "desc",
    },
  });
}

export async function updateGeneratedContract(
  id: number,
  data: Omit<
    Prisma.GeneratedContractUpdateInput,
    "id" | "company" | "creator" | "updater" | "template" | "deal"
  > & {
    templateId?: number;
    dealId?: number | null;
    allowedUserIds?: number[];
  },
  userId: number,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { companyId: true, role: true },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canUpdate = await checkUserPermission(userId, "CONTRACT_UPDATE");
  if (!canUpdate) throw new Error("Você não pode para atualizar contratos.");

  return prisma.$transaction(async (tx) => {
    const contract = await tx.generatedContract.findFirst({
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
        companyId: true,
        templateId: true,
        allowedUserIds: true,
        finalizedAt: true,
        signedAt: true,
        status: true,
      },
    });

    if (!contract) throw new Error("Contrato não encontrado.");

    if (
      data.templateId !== undefined &&
      data.templateId !== contract.templateId
    )
      throw new Error(
        "Não é permitido alterar o modelo de origem do contrato.",
      );

    if (
      data.name !== undefined &&
      (typeof data.name !== "string" || !data.name.trim())
    )
      throw new Error("Informe um nome válido para o contrato.");

    if (
      data.content !== undefined &&
      (!data.content ||
        typeof data.content !== "object" ||
        Array.isArray(data.content))
    )
      throw new Error("O conteúdo do contrato é inválido.");

    if (data.dealId !== undefined && data.dealId !== null) {
      const deal = await tx.deal.findFirst({
        where: {
          id: data.dealId,
          companyId: user.companyId,
        },
        select: {
          id: true,
        },
      });

      if (!deal) throw new Error("Negócio não encontrado.");
    }

    const nextStatus = data.status ?? contract.status;
    const now = new Date();

    const finalizedAt =
      nextStatus === "FINALIZED" || nextStatus === "SIGNED"
        ? (contract.finalizedAt ?? now)
        : null;

    const signedAt =
      nextStatus === "SIGNED" ? (contract.signedAt ?? now) : null;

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

    const updateData: Prisma.GeneratedContractUpdateInput = {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),

      ...(data.content !== undefined ? { content: data.content } : {}),

      ...(data.allowedUserIds !== undefined ? { allowedUserIds } : {}),

      ...(data.pageMargins !== undefined
        ? { pageMargins: data.pageMargins }
        : {}),

      ...(data.sellerType !== undefined ? { sellerType: data.sellerType } : {}),

      ...(data.buyerType !== undefined ? { buyerType: data.buyerType } : {}),

      ...(data.status !== undefined ? { status: data.status } : {}),

      ...(data.dealId !== undefined
        ? data.dealId === null
          ? { deal: { disconnect: true } }
          : { deal: { connect: { id: data.dealId } } }
        : {}),

      finalizedAt,
      signedAt,

      updater: {
        connect: { id: userId },
      },
    };

    return tx.generatedContract.update({
      where: {
        id: contract.id,
      },
      data: updateData,

      include: {
        creator: {
          select: { name: true },
        },
        updater: {
          select: { name: true },
        },
        variables: true,
        template: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  });
}

export async function deleteGeneratedContract(id: number, userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { companyId: true, role: true },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  const canDelete = await checkUserPermission(userId, "CONTRACT_DELETE");
  if (!canDelete) throw new Error("Você pode apagar contratos.");

  return prisma.$transaction(async (tx) => {
    const contract = await tx.generatedContract.findFirst({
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

    if (!contract) throw new Error("Contrato não encontrado.");

    const variableIds = contract.variables.map((variable) => variable.id);

    const deletedContract = await tx.generatedContract.delete({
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
