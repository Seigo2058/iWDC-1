import Image from "next/image";
import type { ReactNode } from "react";

/** Pieces shared by the capture flow's two screens before the result: the
 *  camera (Figma: "User") and the crop screen (Figma: "Cropped Screen"). */

/** The round grey Back at the top left of both screens. */
export function CaptureBackButton({
  label,
  onClick,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-[39.5px] w-[40.6px] shrink-0 items-center justify-center rounded-full bg-black/40 shadow-[0_0_3.6px_rgba(255,255,255,0.25)] transition-opacity hover:opacity-85 disabled:opacity-50"
    >
      <Image src="/images/icons/capture-back.svg" alt="" width={16} height={16} className="size-[16.4px]" />
    </button>
  );
}

/** Dark translucent pill for a hint, progress or an error. */
export function MessagePill({
  children,
  alert = false,
}: {
  children: ReactNode;
  alert?: boolean;
}) {
  return (
    <p
      role={alert ? "alert" : undefined}
      className="rounded-[99px] bg-black/50 px-5 py-2.5 text-center text-base font-semibold leading-[normal] text-white shadow-[0_0_8px_rgba(0,0,0,0.32),0_1px_1px_rgba(0,0,0,0.05),0_4px_12px_rgba(0,0,0,0.03),0_12px_32px_rgba(0,0,0,0.02)] backdrop-blur-[12px]"
    >
      {children}
    </p>
  );
}
