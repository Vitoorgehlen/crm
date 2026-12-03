"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Client, User } from "@/types/index";
import { IoStar, IoStarOutline } from "react-icons/io5";
import styles from "./page.module.css";
import ClientsForm from "@/components/clients/ClientForm";
import { useQueryState } from "nuqs";
import HeaderPage from "@/components/searchbar/page";
import { FaArrowAltCircleLeft, FaArrowAltCircleRight } from "react-icons/fa";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function Clients() {
  const router = useRouter();
  const { token, permissions, isLoading, planRules } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [clientId] = useQueryState("clientId");

  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [search, setSearch] = useQueryState("search", { defaultValue: "" });

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(19);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canCreateClient = permissions?.includes("DEAL_CREATE");

  const [teamClients, setTeamClients] = useQueryState("team", {
    defaultValue: false,
    parse: (v) => v === "true",
    serialize: (v) => String(v),
  });
  const [userId, setUserId] = useQueryState("userId", {
    defaultValue: "",
  });
  const selectedUser = users.find((u) => String(u.id) === userId) || null;

  const fetchClientsData = useCallback(
    async (pageToFetch: number = 1) => {
      if (!token) {
        router.push("/login");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();

        if (search.trim()) params.append("search", search.trim());
        params.append("page", String(pageToFetch));
        params.append("limit", String(limit));
        params.append("showDeals", String(true));
        if (teamClients && selectedUser)
          params.append("userId", String(selectedUser.id));
        if (clientId) params.append("clientId", clientId);
        const hasTeamDeals = planRules?.includes("TEAM_DEALS");

        const url =
          teamClients && hasTeamDeals
            ? `${API}/team-clients?${params.toString()}`
            : `${API}/clients?${params.toString()}`;

        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Erro ao buscar clientes");

        const clientsData = data.data || [];

        setClients(clientsData);
        setTotal(Math.ceil(data.total / limit));
      } catch (err: unknown) {
        console.error(err);
        setError("Erro ao buscar clientes.");
      } finally {
        setLoading(false);
        setInitialLoading(false);
      }
    },
    [token, teamClients, search, planRules, selectedUser, limit, clientId],
  );

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao buscar Usuários");
      setUsers(data);
    } catch (err: unknown) {
      console.error(err);
      setError("Erro ao buscar usuários");
    } finally {
      setLoading(false);
    }
  }, [token]);

  const handleCreate = async (payload: Partial<Client>) => {
    if (!token) {
      router.push("/login");
      return;
    }

    const res = await fetch(`${API}/clients`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Erro");

    await fetchClientsData(page);
  };

  const handleEdit = async (payload: Partial<Client>) => {
    if (!selectedClient?.id) return;
    if (!token) {
      router.push("/login");
      return;
    }

    const res = await fetch(`${API}/clients/${selectedClient.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Erro");

    setClients((prev) => prev.map((c) => (c.id === data.id ? data : c)));
    await fetchClientsData(page);
  };

  function handleDeleteDeal() {
    fetchClientsData(page);
    setIsEditOpen(false);
    setSelectedClient(null);
  }

  function openCreate() {
    setIsCreateOpen(true);
    setSelectedClient(null);
  }

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > total) return;
    setPage(newPage);
  };

  useEffect(() => {
    if (!token || isLoading) return;

    const timer = setTimeout(() => {
      fetchClientsData(page);
    }, 300);

    return () => clearTimeout(timer);
  }, [page, token, clientId, teamClients, selectedUser, search]);

  useEffect(() => {
    if (!token) return;
    if (planRules?.includes("TEAM_DEALS")) fetchUsers();
  }, [token, planRules]);

  useEffect(() => {
    if (!clientId || clients.length === 0) return;
    if (clientId === null) return;

    const client = clients.find((c) => String(c.id) === clientId);

    if (client) {
      setSelectedClient(client);
      setIsEditOpen(true);
    }
  }, [clientId, clients]);

  useEffect(() => {
    setPage(1);
  }, [teamClients, selectedUser, search]);

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <HeaderPage
          title="Clientes"
          search={search}
          setSearch={setSearch}
          teamMode={teamClients}
          add={true}
          setTeamMode={setTeamClients}
          users={users}
          selectedUser={selectedUser}
          setSelectedUser={(user) => setUserId(user?.id?.toString() || "")}
          permissions={permissions}
          onCreate={openCreate}
          showClearButton={!!clientId}
        />

        <div>
          {error ? (
            <div className={styles.noItens}>
              <h3>⚠️ Erro ao carregar clientes</h3>
              <p>Tente novamente ou entre em contato se persistir.</p>
            </div>
          ) : clients.length === 0 && !loading && !initialLoading ? (
            <div className={styles.noItens}>
              <h3>😭 Nenhum cliente encontrada...</h3>
              <p>Tente ajustar os filtros ou criar um cliente novo.</p>
              {canCreateClient && (
                <button
                  type="button"
                  className={`glass ${styles.addClient}`}
                  onClick={openCreate}
                >
                  <div className={styles.clientInfos}>
                    <h4>+</h4>
                    <p>Adicionar cliente</p>
                  </div>
                </button>
              )}
            </div>
          ) : (
            <div className={styles.clientList}>
              {clientId ? (
                <button
                  type="button"
                  className={`glass ${styles.addClient} ${styles.uncheck}`}
                  onClick={() => router.push("/clientes")}
                >
                  <div className={styles.clientInfos}>
                    <p>Mostrar todos</p>
                  </div>
                </button>
              ) : canCreateClient ? (
                <button
                  type="button"
                  className={`glass ${styles.addClient}`}
                  onClick={openCreate}
                >
                  <div className={styles.clientInfos}>
                    <h4>+</h4>
                    <p>Adicionar cliente</p>
                  </div>
                </button>
              ) : (
                <></>
              )}
              {clients.map((client, index) => {
                return (
                  <button
                    key={index}
                    type="button"
                    className={`
                  glass ${styles.client} 
                  ${client.deleteRequest && "glass-danger"} 
                  ${client.isPriority && styles.clientPriority}
                `}
                    onClick={() => {
                      setIsEditOpen(true);
                      setSelectedClient(client);
                    }}
                  >
                    <div className={styles.clientHeader}>
                      {client.isPriority ? (
                        <IoStar className={styles.btnPriorityActiveCard} />
                      ) : (
                        <IoStarOutline className={styles.btnPriorityCard} />
                      )}
                      <IoStarOutline className={styles.starInvisible} />
                    </div>

                    <div className={styles.clientInfos}>
                      <h5>{client.name}</h5>
                      <span>{client.phone}</span>
                    </div>
                    {teamClients && (
                      <span className={styles.user}>
                        {client.creator?.name || "Usuário não encontrado"}
                      </span>
                    )}
                  </button>
                );
              })}

              {!clientId && total > 1 && (
                <div className={styles.pagination}>
                  <button
                    className={`
                            arrow-pagination ${
                              (page <= 1 || loading) &&
                              "arrow-pagination-disable"
                            }
                            `}
                    onClick={() => handlePageChange(page - 1)}
                  >
                    <FaArrowAltCircleLeft />
                  </button>

                  <span>
                    <span className={styles.currentPage}>{page}</span>/{total}
                  </span>

                  <button
                    className={`
                            arrow-pagination ${
                              (page >= total || loading) &&
                              "arrow-pagination-disable"
                            }
                              `}
                    onClick={() => handlePageChange(page + 1)}
                  >
                    <FaArrowAltCircleRight />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <div className={styles.box}>
          {isCreateOpen && (
            <ClientsForm
              mode="create"
              client={undefined}
              onSubmit={handleCreate}
              onClose={() => setIsCreateOpen(false)}
            />
          )}
          {isEditOpen && selectedClient && (
            <ClientsForm
              mode="edit"
              client={selectedClient}
              onClose={() => {
                setIsEditOpen(false);
                setSelectedClient(null);
              }}
              onSubmit={handleEdit}
              onDelete={handleDeleteDeal}
            />
          )}
        </div>
      </main>
    </div>
  );
}
