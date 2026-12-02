import { Suspense } from "react";
import { Checkout } from "@/components/screens/checkout";

export default function Page() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
