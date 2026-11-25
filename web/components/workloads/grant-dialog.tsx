"use client";

import { useState } from "react";

import { FormField } from "@/components/form/form-field";
import { useSession } from "@/components/session/session-context";
import { SelectField } from "@/components/form/select-field";
import { DialogFrame } from "@/components/ui/dialog-frame";
import { TextInput } from "@/components/ui/text-input";
import { createGrant } from "@/lib/api/workloads";
import { useAction } from "@/lib/hooks/use-action";

export const GrantDialog = ({
  initial,
  onClose,
  onCreated,
}: {
  readonly initial?: { readonly issuer: string; readonly subject: string };
  readonly onClose: () => void;
  readonly onCreated: () => void;
}) => {
  const { configuration } = useSession();
  const issuers = (configuration.workloadIssuers ?? []).map((item) => ({ value: item.issuer, label: item.label }));
  const [issuer, setIssuer] = useState(initial?.issuer ?? issuers[0]?.value ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [distribution, setDistribution] = useState("");
  const [access, setAccess] = useState<"pull" | "push">("pull");
  const action = useAction();
  const items = issuers.some((item) => item.value === issuer) ? issuers : [...issuers, { value: issuer, label: issuer }];
  return (
    <DialogFrame
      title="Grant a workload"
      onClose={onClose}
      submitLabel="Grant"
      pending={action.pending}
      submitDisabled={!issuer || !subject.trim() || !distribution.trim()}
      error={action.error}
      onSubmit={() =>
        void action
          .run(() => createGrant({ issuer, subject: subject.trim(), distribution: distribution.trim(), access }))
          .then((done) => {
            if (done) {
              onCreated();
              onClose();
            }
          })
      }
    >
      <FormField label="Issuer">
        <SelectField label="Issuer" items={items} value={issuer} onChange={setIssuer} />
      </FormField>
      <FormField
        label="Subject"
        htmlFor="grant-subject"
        hint="Exactly as in the workload's tokens, e.g. system:serviceaccount:<namespace>:<name> or repo:<owner>/<repo>:ref:refs/heads/main. Whoever holds this name gets the grant, including a later holder if the name is reused."
      >
        <TextInput
          id="grant-subject"
          value={subject}
          className="font-mono text-xs"
          autoComplete="off"
          onChange={(event) => setSubject(event.target.value)}
        />
      </FormField>
      <FormField label="Distribution" htmlFor="grant-distribution" hint="Its base path, e.g. team for /pypi/team/.">
        <TextInput
          id="grant-distribution"
          value={distribution}
          className="font-mono text-xs"
          autoComplete="off"
          onChange={(event) => setDistribution(event.target.value)}
        />
      </FormField>
      <FormField label="Access">
        <SelectField
          label="Access"
          items={[
            { value: "pull", label: "Pull: download from it (needed only if it is private)" },
            { value: "push", label: "Push: upload to its repository (twine, npm publish, mvn deploy)" },
          ]}
          value={access}
          onChange={(value) => setAccess(value as "pull" | "push")}
        />
      </FormField>
    </DialogFrame>
  );
};
