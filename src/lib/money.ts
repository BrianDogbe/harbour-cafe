// Money is stored as whole pesewas (GH₵ 1 = 100 pesewas) and only turned into cedis for display.
export function formatPesewas(pesewas: number): string {
  const cedis = (pesewas / 100).toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `GH₵ ${cedis}`;
}
