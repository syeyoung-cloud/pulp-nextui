/** pulp-workloads' API (on the workloads host): grants to workloads and their share requests. */

import { get, list, post, remove, request, type Page } from "./http";

export type WorkloadGrant = {
  readonly pulp_href: string;
  readonly issuer: string;
  readonly subject: string;
  readonly role: string;
  readonly object: string;
  readonly object_name: string | null;
  readonly created_by: string | null;
  readonly share_request: string;
  readonly pulp_created: string;
};

export type ShareRequestItem = {
  readonly index: number;
  readonly asked: Readonly<Record<string, string>>;
  readonly grantable: boolean;
  readonly object: string | null;
  readonly role: string | null;
  readonly note?: string;
};

export type ShareRequest = {
  readonly state: "pending" | "approved" | "declined";
  readonly expires_at: string;
  readonly issuer: string;
  readonly subject: string;
  readonly label: string;
  readonly shown_claims: Readonly<Record<string, string>>;
  readonly items: readonly ShareRequestItem[];
  readonly granted: readonly { readonly object_prn: string; readonly role: string }[];
};

export const listGrants = (query: Readonly<Record<string, string | number>> = {}): Promise<Page<WorkloadGrant>> =>
  list<WorkloadGrant>("workload_grants/", query);

export const createGrant = (input: {
  readonly issuer: string;
  readonly subject: string;
  readonly distribution: string;
  readonly access: "pull" | "push";
}): Promise<WorkloadGrant> => post<WorkloadGrant>("workload_grants/", input);

export const deleteGrant = (href: string): Promise<unknown> => remove(href);

export const getShareRequest = (id: string): Promise<ShareRequest> =>
  get<ShareRequest>(`workload_share_requests/${encodeURIComponent(id)}/`);

export const approveShareRequest = (id: string, grant: readonly number[]): Promise<ShareRequest> =>
  post<ShareRequest>(`workload_share_requests/${encodeURIComponent(id)}/approve/`, { grant });

export const declineShareRequest = (id: string): Promise<unknown> =>
  request("DELETE", `workload_share_requests/${encodeURIComponent(id)}/`);
