import TermsAndConditionsView from "@/components/terms/TermsAndConditionsView";

interface TermsAndConditionsPageProps {
  searchParams: Promise<{
    userType?: string | string[];
    type?: string | string[];
  }>;
}

export default async function TermsAndConditionsPage({
  searchParams,
}: TermsAndConditionsPageProps) {
  const params = await searchParams;
  const rawType = params?.userType ?? params?.type;
  const resolvedType = (
    Array.isArray(rawType) ? rawType[0] : rawType
  )
    ?.trim()
    .toUpperCase();

  return <TermsAndConditionsView userType={resolvedType || "USER"} />;
}
