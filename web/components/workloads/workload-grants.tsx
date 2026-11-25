"use client";

import { useState } from "react";

import { RemoveButton } from "@/components/content/remove-button";
import { Badge } from "@/components/data/badge";
import { PageHeader } from "@/components/layout/page-header";
import { RefreshButton } from "@/components/layout/refresh-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorText } from "@/components/ui/error-text";
import { Icon } from "@/components/ui/icon";
import { listAll } from "@/lib/api/http";
import { deleteGrant, type WorkloadGrant } from "@/lib/api/workloads";
import { formatRelative, formatTime } from "@/lib/formatting/dates";
import { useResource } from "@/lib/hooks/use-resource";

import { GrantDialog } from "./grant-dialog";
import { WorkloadIdentity } from "./workload-identity";

const roleLabel = (role: string): string =>
  role.endsWith(".pusher") ? "push" : role === "core.rbaccontentguard_downloader" ? "pull" : role;

type Group = { readonly issuer: string; readonly subject: string; readonly grants: readonly WorkloadGrant[] };

const groupOf = (grants: readonly WorkloadGrant[]): readonly Group[] => {
  const groups = new Map<string, Group>();
  for (const grant of grants) {
    const key = `${grant.issuer}\n${grant.subject}`;
    const group = groups.get(key) ?? { issuer: grant.issuer, subject: grant.subject, grants: [] };
    groups.set(key, { ...group, grants: [...group.grants, grant] });
  }
  return [...groups.values()].sort((a, b) => a.subject.localeCompare(b.subject));
};

const load = () => listAll<WorkloadGrant>("workload_grants/");

/** Grants to workloads on the objects you may manage roles on. */
export const WorkloadGrants = () => {
  const grants = useResource(load);
  const [adding, setAdding] = useState<{ issuer: string; subject: string } | "new" | null>(null);
  const groups = grants.data ? groupOf(grants.data) : [];
  return (
    <>
      <PageHeader
        title="Workloads"
        icon={<Icon name="server" size={15} />}
        actions={
          <>
            <RefreshButton onRefresh={grants.reload} />
            <Button variant="primary" leadingIcon={<Icon name="plus" size={13} />} onClick={() => setAdding("new")}>
              New grant
            </Button>
          </>
        }
      />
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[960px] flex-col gap-4 px-4 py-6 md:px-8">
          <p className="text-[13px] leading-5 text-foreground-tertiary">
            A workload (a container, a CI job) uses Pulp with its own OIDC token, sent as the password with the username{" "}
            <code className="font-mono text-foreground-secondary">__token__</code>, under the grants here. A grant names the
            workload by its exact issuer and subject; removing one takes effect at its next request. Workloads can also ask
            for access with a link that opens here.
          </p>
          <ErrorText message={grants.error} />
          {grants.data && groups.length === 0 ? (
            <EmptyState
              icon={<Icon name="server" size={18} />}
              title="No grants yet"
              description="You see grants on the repositories and distributions you may manage roles on."
            />
          ) : null}
          {groups.map((group) => (
            <section key={`${group.issuer}\n${group.subject}`} className="overflow-hidden rounded-lg border border-border bg-surface">
              <div className="flex items-start gap-3 border-b border-border px-4 py-3">
                <Icon name="server" size={14} className="mt-0.5 shrink-0 text-foreground-tertiary" />
                <div className="min-w-0 flex-1">
                  <WorkloadIdentity issuer={group.issuer} subject={group.subject} />
                </div>
                <Button size="small" leadingIcon={<Icon name="plus" size={12} />} onClick={() => setAdding({ issuer: group.issuer, subject: group.subject })}>
                  Grant more
                </Button>
              </div>
              <ul className="divide-y divide-border-subtle">
                {group.grants.map((grant) => (
                  <li key={grant.pulp_href} className="group/row flex items-center gap-3 px-4 py-2.5 text-[13px]">
                    <Badge tone={roleLabel(grant.role) === "push" ? "warning" : roleLabel(grant.role) === "pull" ? "accent" : "danger"}>{roleLabel(grant.role)}</Badge>
                    <span className="min-w-0 flex-1 truncate">{grant.object_name ?? <span className="text-foreground-quaternary">deleted object</span>}</span>
                    <span className="hidden text-xs text-foreground-tertiary sm:inline" title={formatTime(grant.pulp_created)}>
                      {grant.created_by ?? "?"} · {formatRelative(grant.pulp_created)}
                      {grant.share_request ? " · by request" : ""}
                    </span>
                    <RemoveButton
                      what={`this grant`}
                      body="The workload loses this access at its next request."
                      onConfirm={() => deleteGrant(grant.pulp_href)}
                      onDone={() => void grants.reload()}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      {adding ? (
        <GrantDialog
          initial={adding === "new" ? undefined : adding}
          onClose={() => setAdding(null)}
          onCreated={() => void grants.reload()}
        />
      ) : null}
    </>
  );
};
