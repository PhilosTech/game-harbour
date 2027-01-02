import { getFormatter, getTranslations } from "next-intl/server";

type GameDatesProps = {
  createdAt: Date;
  updatedAt: Date;
};

export async function GameDates({ createdAt, updatedAt }: GameDatesProps) {
  const t = await getTranslations("bridge");
  const format = await getFormatter();
  const day = (date: Date) => format.dateTime(date, { day: "numeric", month: "short", year: "numeric" });

  return (
    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <time dateTime={updatedAt.toISOString()}>{t("updatedOn", { date: day(updatedAt) })}</time>
      <time dateTime={createdAt.toISOString()}>{t("createdOn", { date: day(createdAt) })}</time>
    </p>
  );
}
