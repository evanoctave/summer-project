import { describe, it, expect } from 'vitest';
import {
    calcISO,
    calcKPctHitting,
    calcBBPctHitting,
    calcWOBA,
    calcFIP,
    calcKPctPitching,
    calcBBPctPitching,
} from '../utils/calcAdvancedMetrics';

describe('calcISO', () => {
    it('returns slg minus avg', () => {
      expect(calcISO(0.58, 0.312)).toBeCloseTo(0.268);
    });
    it('returns 0 when both are 0', () => {
      expect(calcISO(0, 0)).toBe(0);
    });
  });

  describe('calcKPctHitting', () => {
    it('returns k / (ab + bb)', () => {
      expect(calcKPctHitting(88, 350, 50)).toBeCloseTo(88 / 400);
    });
    it('returns null when ab + bb is 0', () => {
      expect(calcKPctHitting(0, 0, 0)).toBeNull();
    });
    it('returns 0 when k is 0 but pa is not', () => {
      expect(calcKPctHitting(0, 100, 20)).toBe(0);
    });
  });

  describe('calcBBPctHitting', () => {
    it('returns bb / (ab + bb)', () => {
      expect(calcBBPctHitting(50, 350)).toBeCloseTo(50 / 400);
    });
    it('returns null when ab + bb is 0', () => {
      expect(calcBBPctHitting(0, 0)).toBeNull();
    });
    it('returns 0 when bb is 0 but ab is not', () => {
      expect(calcBBPctHitting(0, 100)).toBe(0);
    });
  });

  describe('calcWOBA', () => {
    it('weights a single correctly', () => {
      expect(calcWOBA(0, 1, 0, 0, 0, 1)).toBeCloseTo(0.89);
    });
    it('weights a home run correctly', () => {
      expect(calcWOBA(0, 0, 0, 0, 1, 1)).toBeCloseTo(2.1);
    });
    it('returns null when pa is 0', () => {
      expect(calcWOBA(0, 0, 0, 0, 0, 0)).toBeNull();
    });
    it('returns 0 when no productive events but pa > 0', () => {
      expect(calcWOBA(0, 0, 0, 0, 0, 10)).toBe(0);
    });
  });

  describe('calcFIP', () => {
    it('computes fip from components', () => {
      expect(calcFIP(10, 30, 100, 150)).toBeCloseTo(3.33, 1);
    });
    it('returns null when ip is 0', () => {
      expect(calcFIP(5, 10, 50, 0)).toBeNull();
    });
    it('uses custom constant when provided', () => {
      expect(calcFIP(0, 0, 0, 100, 4.0)).toBeCloseTo(4.0);
    });
  });

  describe('calcKPctPitching', () => {
    it('uses BF = IP×3 + H + BB as denominator', () => {
      expect(calcKPctPitching(100, 50, 150, 30)).toBeCloseTo(100 /
  330);
    });
    it('returns null when BF is 0', () => {
      expect(calcKPctPitching(0, 0, 0, 0)).toBeNull();
    });
    it('returns 0 when k is 0 but BF is not', () => {
      expect(calcKPctPitching(0, 50, 150, 30)).toBe(0);
    });
  });

  describe('calcBBPctPitching', () => {
    it('uses BF = IP×3 + H + BB as denominator', () => {
      expect(calcBBPctPitching(30, 50, 150)).toBeCloseTo(30 / 330);
    });
    it('returns null when BF is 0', () => {
      expect(calcBBPctPitching(0, 0, 0)).toBeNull();
    });
  });