import { getTranslations } from "next-intl/server";
import { AccountButton } from "@/components/bridge/account-button";
import { SignOutButton } from "@/components/bridge/sign-out-button";
import { auth } from "@/lib/auth";

/** Who is signed in. On phones the name and "Sign out" are in the account dialog. */
export async function HostHeaderActions() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const t = await getTranslations("bridge");
  const { name, username } = session.user;
  const label = name ?? username ?? t("defaultHostName");

  return (
    <>
      <span
        title={label}
        className="hidden max-w-48 truncate text-sm text-foreground/85 md:block"
      >
        {label}
      </span>
      <AccountButton username={username ?? label} />
      <div className="hidden md:block">
        <SignOutButton />
      </div>
    </>
  );
}
