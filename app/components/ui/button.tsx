import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "./utils";

/** 미리보기 도구·입력칸 안 아이콘·손님 안내 화면만 쓰는 옛 버튼. 새 화면은 components/renewal/button의 AmButton을 쓴다. */
const buttonVariants = cva(
  "site-button whitespace-nowrap [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: "site-button-primary",
        outline: "site-button-outline",
        secondary: "site-button-secondary",
        ghost: "site-button-ghost",
        media: "site-button-media",
      },
      size: {
        default: "",
        compact: "site-button-compact",
        icon: "site-button-icon",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  iconAppearance = "bare",
  iconSize,
  buttonWidth,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    iconAppearance?: "bare" | "framed";
    iconSize?: "compact";
    buttonWidth?: "full";
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      data-icon-appearance={size === "icon" ? iconAppearance : undefined}
      data-icon-size={size === "icon" ? iconSize : undefined}
      data-button-width={buttonWidth}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
