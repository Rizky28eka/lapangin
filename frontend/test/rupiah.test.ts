import { describe, expect, it } from 'vitest';
import { formatRupiah } from '../src/utils/rupiah';

describe('formatRupiah', () => {
  it('memberi pemisah ribuan', () => {
    expect(formatRupiah(150000)).toBe('Rp 150.000');
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  it('menangani nilai negatif', () => {
    expect(formatRupiah(-25000)).toBe('-Rp 25.000');
  });

  it('menolak pecahan agar uang tidak pernah desimal', () => {
    expect(() => formatRupiah(10.5)).toThrow(RangeError);
  });
});
