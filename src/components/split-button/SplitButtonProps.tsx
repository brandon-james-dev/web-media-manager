import * as React from "react";
import type { ButtonVariant, DropdownSide } from "./types";

export interface SplitButtonProps {
    label: string;
    buttonVariant?: ButtonVariant; // primary button variant; default: "default"
    buttonType?: "button" | "submit" | "reset"; // primary button type; default: "button"
    onPrimaryClick: () => void;
    menuItems: { label: React.ReactNode; onClick: () => void; }[];
    dropdownSide?: DropdownSide; // default: "right"
    dropdownTriggerContent?: React.ReactNode; // custom content next to dropdown icon
}
