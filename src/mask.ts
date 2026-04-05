export type ReplacementMap = Record<string, RegExp>;

export type MaskValues = {
  masked: string;
  unmasked: string;
  complete: boolean;
};

export const defaultReplacement: ReplacementMap = {
  "9": /\d/,
  A: /[A-Za-z]/,
  "*": /[A-Za-z0-9]/
};

const isToken = (char: string, replacement: ReplacementMap) =>
  Object.prototype.hasOwnProperty.call(replacement, char);

export const getMaskCapacity = (
  mask: string,
  replacement: ReplacementMap = defaultReplacement
) => {
  let total = 0;

  for (const char of mask) {
    if (isToken(char, replacement)) {
      total += 1;
    }
  }

  return total;
};

export const resolveMask = (
  mask: string | string[],
  value: string,
  replacement: ReplacementMap = defaultReplacement
) => {
  if (!Array.isArray(mask)) {
    return mask;
  }

  const normalizedLength = value.length;
  const sortedMasks = [...mask].sort(
    (left, right) =>
      getMaskCapacity(left, replacement) - getMaskCapacity(right, replacement)
  );

  for (const currentMask of sortedMasks) {
    if (normalizedLength <= getMaskCapacity(currentMask, replacement)) {
      return currentMask;
    }
  }

  return sortedMasks[sortedMasks.length - 1] ?? "";
};

export const stripMask = (
  value: string,
  mask: string,
  replacement: ReplacementMap = defaultReplacement
) => {
  let cursor = 0;
  let result = "";

  for (const char of value) {
    while (cursor < mask.length && !isToken(mask[cursor], replacement)) {
      if (char === mask[cursor]) {
        cursor += 1;
        continue;
      }

      cursor += 1;
    }

    if (cursor >= mask.length) {
      break;
    }

    const token = mask[cursor];
    const matcher = replacement[token];

    if (matcher?.test(char)) {
      result += char;
      cursor += 1;
    }
  }

  return result;
};

export const applyMask = (
  rawValue: string,
  maskInput: string | string[],
  replacement: ReplacementMap = defaultReplacement,
  maskPlaceholder = ""
): MaskValues => {
  const mask = resolveMask(maskInput, rawValue, replacement);
  const cleanValue = rawValue ?? "";

  let masked = "";
  let unmasked = "";
  let valueIndex = 0;

  for (const char of mask) {
    if (!isToken(char, replacement)) {
      if (maskPlaceholder || (unmasked.length > 0 && valueIndex < cleanValue.length)) {
        masked += char;
      }
      continue;
    }

    const matcher = replacement[char];
    let nextChar = cleanValue[valueIndex];

    while (nextChar && !matcher.test(nextChar)) {
      valueIndex += 1;
      nextChar = cleanValue[valueIndex];
    }

    if (!nextChar) {
      if (maskPlaceholder) {
        masked += maskPlaceholder;
      }
      continue;
    }

    masked += nextChar;
    unmasked += nextChar;
    valueIndex += 1;
  }

  return {
    masked,
    unmasked,
    complete: unmasked.length === getMaskCapacity(mask, replacement)
  };
};

export const parseMaskedValue = (
  value: string,
  maskInput: string | string[],
  replacement: ReplacementMap = defaultReplacement
) => {
  const fallbackMask = Array.isArray(maskInput) ? maskInput[maskInput.length - 1] ?? "" : maskInput;
  const rawValue = stripMask(value, fallbackMask, replacement);

  return applyMask(rawValue, maskInput, replacement);
};
