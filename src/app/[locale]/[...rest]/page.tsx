import { notFound } from "next/navigation";

/** The @headerActions slot matches every address, so unknown ones have to be refused here. */
export default function UnknownPage() {
  notFound();
}
