/** One cell for a spreadsheet file. A name that starts like a formula is kept as plain words. */
export function csvCell(value: unknown): string {
  const s = String(value ?? '')
  const text =
    /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s
  return `"${text.replace(/"/g, '""')}"`
}
