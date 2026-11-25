"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { Badge } from "@/components/data/badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/error-text";
import { Icon } from "@/components/ui/icon";
import { approveShareRequest, declineShareRequest, getShareRequest } from "@/lib/api/workloads";
import { formatRelative } from "@/lib/formatting/dates";
import { useAction } from "@/lib/hooks/use-action";
import { useResource } from "@/lib/hooks/use-resource";
import { classNames } from "@/lib/utilities/class-names";

import { WorkloadIdentity } from "./workload-identity";

const askedText = (asked: Readonly<Record<string, string>>): string => `${asked.access} ${asked.distribution}`;

/** pull and push read as such; any other role is out of the ordinary and is shown as a warning. */
const roleBadge = (role: string | null) =>
  role === "core.rbaccontentguard_downloader" ? (
    <Badge tone="accent">pull</Badge>
  ) : role?.endsWith(".pusher") ? (
    <Badge tone="warning">push</Badge>
  ) : (
    <Badge tone="danger">{role}</Badge>
  );

/**
 * A workload's share request, for a member to decide. The workload made it with its own token, so
 * the issuer and subject here are verified; the label is the workload's own words. Nothing is
 * pre-selected, and you may give less than was asked.
 */
export const ApproveRequest = () => {
  const id = useSearchParams().get("id") ?? "";
  const load = useCallback(() => getShareRequest(id), [id]);
  const share = useResource(load);
  const [chosen, setChosen] = useState<readonly number[]>([]);
  const action = useAction();
  const data = share.data;
  const pending = data?.state === "pending";

  return (
    <>
      <PageHeader title="Share request" icon={<Icon name="shield" size={15} />} />
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[720px] flex-col gap-6 px-4 py-6 md:px-8">
          <ErrorText message={share.error ? `${share.error} (it may have lapsed: requests last 10 minutes)` : action.error} />
          {data ? (
            <>
              <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
                <span className="text-xs text-foreground-tertiary">A workload asks for access. It is</span>
                <WorkloadIdentity issuer={data.issuer} subject={data.subject} large />
                {Object.keys(data.shown_claims).length > 0 ? (
                  <dl className="flex flex-col gap-1 border-t border-border-subtle pt-3 text-xs">
                    {Object.entries(data.shown_claims).map(([key, value]) => (
                      <div key={key} className="flex gap-2">
                        <dt className="w-32 shrink-0 text-foreground-tertiary">{key}</dt>
                        <dd className="break-all font-mono font-medium text-foreground">{value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                {data.label ? (
                  <p className="border-t border-border-subtle pt-3 text-[13px] text-foreground-secondary">
                    In its own words: <q className="break-words">{data.label}</q>
                  </p>
                ) : null}
                <p className="text-xs text-foreground-tertiary">
                  A grant is to this exact subject: if the name is ever reused, the new holder gets it too.
                  {pending ? ` This request lapses ${formatRelative(data.expires_at)}.` : ""}
                </p>
              </section>

              <section className="flex flex-col gap-2">
                <h2 className="text-[13px] font-medium text-foreground">It asks for</h2>
                <ul className="flex flex-col divide-y divide-border-subtle rounded-lg border border-border bg-surface">
                  {data.items.map((item) => (
                    <li key={item.index}>
                      <label
                        className={classNames(
                          "flex items-start gap-3 px-4 py-3",
                          item.grantable && pending ? "cursor-default" : "opacity-60",
                        )}
                      >
                        <input
                          type="checkbox"
                          disabled={!item.grantable || !pending}
                          checked={chosen.includes(item.index)}
                          onChange={(event) =>
                            setChosen(event.target.checked ? [...chosen, item.index] : chosen.filter((i) => i !== item.index))
                          }
                          className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]"
                        />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="font-mono text-xs text-foreground-secondary">asked: {askedText(item.asked)}</span>
                          {item.object ? (
                            <span className="text-[13px] text-foreground">
                              grants {roleBadge(item.role)} on {item.object}
                            </span>
                          ) : null}
                          {item.note ? <span className="text-xs text-foreground-tertiary">{item.note}</span> : null}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>

              {pending ? (
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    pending={action.pending}
                    onClick={() => void action.run(() => declineShareRequest(id)).then((done) => { if (done) { void share.reload(); } })}
                  >
                    Decline
                  </Button>
                  <Button
                    variant="primary"
                    disabled={chosen.length === 0}
                    pending={action.pending}
                    onClick={() => void action.run(() => approveShareRequest(id, chosen)).then((done) => { if (done) { void share.reload(); } })}
                  >
                    Grant {chosen.length || ""} selected
                  </Button>
                </div>
              ) : (
                <p className="rounded-lg border border-border bg-background-secondary px-4 py-3 text-[13px] text-foreground-secondary">
                  {data.state === "approved"
                    ? `Approved: ${data.granted.length} granted. The workload can use them now.`
                    : "Declined. The workload is told when it checks back."}
                </p>
              )}
            </>
          ) : null}
        </div>
      </div>
    </>
  );
};
