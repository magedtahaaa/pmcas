"use client";

import { useEffect, useState } from "react";

import { SHARED_KEYS } from "@/branding/navigation";

export type SharedClient = {
  id: string;
  name: string;
  reference?: string | null;
  reportingCurrency?: string;
  reportingTimezone?: string;
  role?: string;
};

type WorkspaceEntry = {
  workspace: { id: string; name: string };
  isWorkspaceAdmin: boolean;
  clients: SharedClient[];
};

/**
 * Clients and workspace come from the same session API the client-performance pages use
 * (same origin, same session cookie), so both halves of the system show the same list.
 */
export function useSharedWorkspace() {
  const [clients, setClients] = useState<SharedClient[]>([]);
  const [adminWorkspaceId, setAdminWorkspaceId] = useState<string | null>(null);
  const [activeClientId, setActiveClientId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/workspaces", { headers: { Accept: "application/json" } });
        if (!response.ok) return;
        const body = (await response.json()) as { workspaces: WorkspaceEntry[] };
        if (cancelled) return;
        const list = body.workspaces.flatMap((entry) => entry.clients);
        setClients(list);
        setAdminWorkspaceId(body.workspaces.find((entry) => entry.isWorkspaceAdmin)?.workspace.id ?? null);
        let stored: string | null = null;
        try {
          stored = window.localStorage.getItem(SHARED_KEYS.activeClient);
        } catch {
          stored = null;
        }
        const match = list.find((client) => client.reference === stored || client.id === stored) ?? list[0];
        setActiveClientId(match?.id ?? null);
      } catch {
        // The navigation still works without the client list.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function selectClient(clientId: string) {
    const client = clients.find((entry) => entry.id === clientId);
    if (!client) return;
    setActiveClientId(client.id);
    try {
      window.localStorage.setItem(SHARED_KEYS.activeClient, client.reference ?? client.id);
    } catch {
      // Selection still applies to this page.
    }
  }

  const activeClient = clients.find((client) => client.id === activeClientId) ?? null;

  return { clients, activeClient, adminWorkspaceId, selectClient };
}
