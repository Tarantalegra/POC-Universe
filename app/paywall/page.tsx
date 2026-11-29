import { Paywall } from "@/components/screens/paywall";

export default async function Page({ searchParams }: { searchParams: Promise<{ why?: string }> }) {
  const { why } = await searchParams;
  return <Paywall limitReached={why === "limit"} />;
}
