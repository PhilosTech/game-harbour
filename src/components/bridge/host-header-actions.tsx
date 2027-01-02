import { getTranslations } from "next-intl/server";
import { AccountButton } from "@/components/bridge/account-button";
import { SignOutButton } from "@/components/bridge/sign-out-button";
import { auth } from "@/lib/auth";

/** Who is signed in. On phones only the person icon fits; the rest is in the account dialog. */
export async function HostHeaderActions() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const t = await getTranslations("bridge");
  const { name, username } = session.user;
  const label = name ?? username ?? t("defaultHostName");

  return (
    <div className="flex h-[2.875rem] items-center rounded-xl border border-border bg-card/95 shadow-sm backdrop-blur-sm md:p-1">
      <AccountButton username={username ?? label} label={label} />
      <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-border md:block" />
      <div className="hidden md:block">
        <SignOutButton variant="header" />
      </div>
    </div>
  );
}
