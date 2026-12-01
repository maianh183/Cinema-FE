// Keep numeric inputs editable; convert only at the submission boundary.
export function numericFields(draft, fields) {
  const result = { ...draft };
  for (const field of fields) {
    const value = draft[field];
    result[field] = value == null || String(value).trim() === '' ? NaN : Number(value);
  }
  return result;
}
