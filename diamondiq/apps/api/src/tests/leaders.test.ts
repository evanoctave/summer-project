import {describe, it, expect} from 'vitest';
import {toLeaderCategory} from '../routes/leaders';

describe('toLeaderCategory', () => {
    it('maps hitting stats correctly', () => {
        expect(toLeaderCategory('avg')).toBe('battingAverage');
        expect(toLeaderCategory('homeRuns')).toBe('homeRuns');
        expect(toLeaderCategory('rbi')).toBe('runsBattedIn');
        expect(toLeaderCategory('ops')).toBe('onBasePlusSlugging');
    });

    it('maps pitching stats correctly', () => {
        expect(toLeaderCategory('era')).toBe('earnedRunAverage');
        expect(toLeaderCategory('strikeOuts')).toBe('strikeouts');
        expect(toLeaderCategory('whip')).toBe('walksAndHitsPerInningPitched');
    });

    it('returns unchanged input for unknown stats', () => {
        expect(toLeaderCategory('someUnknownStat')).toBe('someUnknownStat');
    });
});
