import { Suspense } from "react";

import { ApproveRequest } from "@/components/workloads/approve-request";

export default function ApprovePage() {
  return (
    <Suspense>
      <ApproveRequest />
    </Suspense>
  );
}
