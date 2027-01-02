import { AdminEntryLink } from "@/components/admin/admin-entry-link";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomeHeaderActions({ params }: Props) {
  return <AdminEntryLink locale={(await params).locale} />;
}
