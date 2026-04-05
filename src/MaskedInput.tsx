import {
  ChangeEvent,
  ForwardedRef,
  InputHTMLAttributes,
  forwardRef,
  useRef,
  useState
} from "react";
import {
  MaskValues,
  ReplacementMap,
  applyMask,
  defaultReplacement,
  parseMaskedValue
} from "./mask";

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "onChange"
>;

export type MaskedInputProps = NativeInputProps & {
  mask: string | string[];
  value?: string;
  defaultValue?: string;
  replacement?: ReplacementMap;
  maskPlaceholder?: string;
  onValueChange?: (
    values: MaskValues,
    event: ChangeEvent<HTMLInputElement>
  ) => void;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
};

const assignRef = (
  ref: ForwardedRef<HTMLInputElement>,
  value: HTMLInputElement | null
) => {
  if (typeof ref === "function") {
    ref(value);
    return;
  }

  if (ref) {
    ref.current = value;
  }
};

function MaskedInputComponent(
  {
    mask,
    value,
    defaultValue = "",
    replacement = defaultReplacement,
    maskPlaceholder = "",
    onValueChange,
    onChange,
    ...props
  }: MaskedInputProps,
  forwardedRef: ForwardedRef<HTMLInputElement>
) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isControlled = value !== undefined;
  const initialValue = applyMask(defaultValue, mask, replacement, maskPlaceholder);
  const [internalValue, setInternalValue] = useState(initialValue.unmasked);

  const sourceValue = isControlled ? value ?? "" : internalValue;
  const formatted = applyMask(sourceValue, mask, replacement, maskPlaceholder);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValues = parseMaskedValue(event.target.value, mask, replacement);

    if (!isControlled) {
      setInternalValue(nextValues.unmasked);
    }

    if (event.target.value !== nextValues.masked) {
      event.target.value = nextValues.masked;
    }

    onValueChange?.(nextValues, event);
    onChange?.(event);
  };

  return (
    <input
      {...props}
      ref={(node) => {
        inputRef.current = node;
        assignRef(forwardedRef, node);
      }}
      value={formatted.masked}
      onChange={handleChange}
    />
  );
}

export const MaskedInput = forwardRef(MaskedInputComponent);
MaskedInput.displayName = "MaskedInput";
