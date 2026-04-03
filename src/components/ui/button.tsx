"use client";

import Link from "next/link";
import React from "react";

type Props =
  | ({ href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>)
  | ({ href?: never } & React.ButtonHTMLAttributes<HTMLButtonElement>);

function ButtonImpl(props: Props & { variant?: "primary" | "ghost" }) {
  const variant = (props as any).variant ?? "primary";
  const cls = `ts-btn ${variant === "primary" ? "ts-btnPrimary" : "ts-btnGhost"}`;

  if ("href" in props && props.href) {
    const { href, children, ...rest } = props as any;
    return (
      <Link className={cls} href={href} {...rest}>
        {children}
      </Link>
    );
  }

  const { children, ...rest } = props as any;
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}

// Default export for existing imports: import Button from ".../ui/button";
export default ButtonImpl;

// Named export for shadcn-like imports: import { Button } from "@/components/ui/button";
export const Button = ButtonImpl;
