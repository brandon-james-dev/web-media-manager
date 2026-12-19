import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";

/**
 * One labelled form field that rings itself while its value differs from the
 * song's. Every metadata field on the form is this component, so the label,
 * the dirty ring and the change wiring exist once.
 */
export function DirtyField({
  name,
  label,
  defaultValue,
  dirty,
  onDirtyChange,
  multiline = false,
  className,
  dirtyClassName = "dark:border-accent/50",
}: {
  name: string;
  /** Omitted when the field's label sits in a header row instead. */
  label?: string;
  defaultValue: string | number | undefined;
  dirty: boolean;
  /** Called with the field's next value whenever the reader types. */
  onDirtyChange: (value: string) => void;
  multiline?: boolean;
  /** Classes always applied, such as a max height. */
  className?: string;
  /** Classes added while the field is dirty. */
  dirtyClassName?: string;
}) {
  const fieldClassName = cn(className, dirty && dirtyClassName);

  return (
    <div>
      {label ? (
        <Label className="pb-1" htmlFor={name}>
          {label}
        </Label>
      ) : null}

      {multiline ? (
        <Textarea
          id={name}
          name={name}
          defaultValue={defaultValue}
          autoComplete="off"
          onChange={(evt) => onDirtyChange(evt.currentTarget.value)}
          className={fieldClassName}
        />
      ) : (
        <Input
          id={name}
          name={name}
          defaultValue={defaultValue}
          autoComplete="off"
          onChange={(evt) => onDirtyChange(evt.currentTarget.value)}
          className={fieldClassName}
        />
      )}
    </div>
  );
}
