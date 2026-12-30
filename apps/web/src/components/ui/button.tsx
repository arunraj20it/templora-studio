import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
export const buttonVariants = cva(
  "btn inline-flex items-center justify-center gap-2 disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "primary",
        outline: "outlineBtn",
        ghost: "ghost",
        destructive: "danger",
      },
      size: { default: "", icon: "square", sm: "small" },
    },
    defaultVariants: { variant: "outline", size: "default" },
  },
);
export function Button({
  asChild,
  variant,
  size,
  className = "",
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp className={buttonVariants({ variant, size, className })} {...props} />
  );
}
