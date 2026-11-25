import { classNames } from "@/lib/utilities/class-names";

/** A workload's issuer and subject, shown as what they are: exact strings. */
export const WorkloadIdentity = ({
  issuer,
  subject,
  large = false,
}: {
  readonly issuer: string;
  readonly subject: string;
  readonly large?: boolean;
}) => (
  <div className={classNames("flex min-w-0 flex-col", large ? "gap-1.5" : "gap-0.5")}>
    <span className={classNames("break-all font-mono text-foreground", large ? "text-sm font-medium" : "text-[13px]")}>
      {subject}
    </span>
    <span className={classNames("break-all font-mono text-foreground-tertiary", large ? "text-xs" : "text-2xs")}>
      {issuer}
    </span>
  </div>
);
