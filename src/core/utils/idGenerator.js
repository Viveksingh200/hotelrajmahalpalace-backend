/**
 * Generates monotonic string identifiers (e.g. RES-2046, EMP-005)
 * safely by scanning the highest existing numeric suffix rather than
 * counting documents, preventing collisions after record deletions.
 */
export async function generateNextId(
  repository,
  prefix,
  minBase = 0,
  padWidth = 0
) {
  const rows = await repository.findAll({}, { id: 1 });
  let maxNum = minBase;

  for (const row of rows) {
    const raw = String(row.id || "");
    if (!raw.startsWith(prefix)) continue;
    const parsed = parseInt(raw.slice(prefix.length), 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }

  const next = maxNum + 1;
  const suffix =
    padWidth > 0 ? String(next).padStart(padWidth, "0") : String(next);
  return `${prefix}${suffix}`;
}
