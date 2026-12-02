import type { VariantProps } from "class-variance-authority";
import type { buttonVariants } from "../ui/button";

export type DropdownSide = "left" | "right" | "top" | "bottom";

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;