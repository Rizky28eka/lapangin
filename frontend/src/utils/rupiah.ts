/** Format bilangan bulat rupiah, mis. 150000 menjadi "Rp 150.000". */
export function formatRupiah(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new RangeError('Nominal rupiah harus bilangan bulat');
  }
  const sign = amount < 0 ? '-' : '';
  const digits = Math.abs(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${digits}`;
}
