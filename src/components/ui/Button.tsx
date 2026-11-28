"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { audio } from "@/game/systems/AudioManager";

type Variant = "primary" | "secondary" | "ghost" | "danger";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
  size?: "sm" | "md" | "lg";
  silent?: boolean;
}

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-[#ffe066] to-[#ffb800] text-[#161000] border-[#fff1a8] shadow-[0_0_24px_rgba(255,210,58,0.35)] hover:brightness-110",
  secondary:
    "bg-[rgba(8,16,30,0.72)] text-white border-[rgba(34,229,255,0.55)] hover:bg-[rgba(34,229,255,0.16)] shadow-[0_0_18px_rgba(34,229,255,0.12)]",
  ghost: "bg-[rgba(255,255,255,0.06)] text-white border-white/15 hover:bg-white/15",
  danger: "bg-[rgba(120,10,20,0.75)] text-white border-[#ff5a66]/60 hover:bg-[rgba(190,20,35,0.8)]",
};

const SIZE = {
  sm: "px-3 py-1.5 text-sm gap-1.5",
  md: "px-5 py-2.5 text-lg gap-2",
  lg: "px-8 py-3.5 text-2xl gap-3",
};

export default function Button({
  variant = "secondary",
  icon,
  size = "md",
  silent,
  className = "",
  children,
  onClick,
  disabled,
  ...rest
}: Props) {
  return (
    <button
      {...rest}
      disabled={disabled}
      onClick={(e) => {
        if (!silent && !disabled) audio.click();
        onClick?.(e);
      }}
      className={`sr-display pointer-events-auto inline-flex select-none items-center justify-center rounded-md border [clip-path:polygon(8px_0,100%_0,calc(100%-8px)_100%,0_100%)] transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}
