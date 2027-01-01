import Image from "next/image";

type PageBackdropProps = {
  src: string;
  /** Height per breakpoint; ends above the first block of plain text. */
  heightClassName?: string;
  positionClassName?: string;
  /** Cap on desktop: keeps the main objects beside the text and above the cards. */
  widthClassName?: string;
};

const HARBOUR_POSITION =
  "object-[84%_0] md:object-[70%_28%] lg:object-[100%_14%]";

/** Decorative page picture. Positioned against the page, so it also sits behind the shared header. */
export function PageBackdrop({
  src,
  heightClassName = "h-[29rem] md:h-[38rem] lg:h-[31rem]",
  positionClassName = HARBOUR_POSITION,
  widthClassName = "lg:max-w-[66rem]",
}: PageBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-x-0 top-[calc(env(safe-area-inset-top)+1.5rem)] -z-10 overflow-hidden mask-[linear-gradient(to_bottom,transparent,black_14%,black_62%,transparent)] md:top-0 md:mask-[linear-gradient(to_bottom,black_70%,transparent)] ${heightClassName}`}
    >
      <div className={`absolute inset-y-0 right-0 w-full lg:mask-[linear-gradient(to_right,transparent,black_35%)] ${widthClassName}`}>
        <Image
          src={src}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 66rem, (min-width: 768px) 100vw, 180vw"
          className={`object-cover ${positionClassName}`}
        />
      </div>
      <div className="absolute inset-0 hidden bg-linear-to-r from-background/90 via-background/50 via-40% to-transparent to-65% md:block" />
    </div>
  );
}
