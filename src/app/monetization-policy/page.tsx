import MonetizationPolicyView from "@/components/terms/MonetizationPolicyView";

interface MonetizationPolicyPageProps {
  searchParams: Promise<{
    userType?: string | string[];
    type?: string | string[];
  }>;
}

export default async function MonetizationPolicyPage({
  searchParams,
}: MonetizationPolicyPageProps) {
  const params = await searchParams;
  const rawType = params?.userType ?? params?.type;
  const resolvedType = (Array.isArray(rawType) ? rawType[0] : rawType)
    ?.trim()
    .toUpperCase();

  return (
    <MonetizationPolicyView
      initialUserType={resolvedType || "MONETIZATION_POLICY"}
    />
  );
}

