import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export default async function ComparePage(props: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await props.searchParams;
  return <CompareClient initialA={a} initialB={b} />;
}
