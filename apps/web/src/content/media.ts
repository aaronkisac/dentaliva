/**
 * DSN-116: medya listesi limit yardımcısı — CRM'deki "anasayfa limiti"
 * alanının tek kaynağı. limit boşsa (alan unset/null) 3'e düşer (Studio
 * initialValue ile aynı); negatif/tamsayı-dışı değerler tabana yuvarlanır.
 */
export function splitByLimit<T>(items: T[], limit?: number): { visible: T[]; extra: T[] } {
  const max =
    typeof limit === "number" && Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 3;
  return { visible: items.slice(0, max), extra: items.slice(max) };
}
