import { Suspense } from "react";
import { Paywall } from "@/components/screens/paywall";

export default function Page() {
  return (
    <Suspense>
      <Paywall />
    </Suspense>
  );
}
