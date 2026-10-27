import { useId, type ComponentProps } from "react";
import { Search } from "lucide-react";
import { Field, FieldLabel } from "./ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group";

/** Shared search composition; appearance and focus belong to shadcn. */
export function SearchField({
  label,
  id: suppliedId,
  className,
  ...props
}: ComponentProps<typeof InputGroupInput> & { label: string }) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id} className="sr-only">
        {label}
      </FieldLabel>
      <InputGroup>
        <InputGroupInput
          id={id}
          placeholder={label}
          autoComplete="off"
          enterKeyHint="search"
          {...props}
        />
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
