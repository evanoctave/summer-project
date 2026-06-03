import {describe, it, expect } from 'vitest';
import { normalizeStandings } from '../routes/standings';

const mockData = {
    records: [
        {
            division: { id: 201, name: 'American League East' },
            teamRecords: [
                {
                    team: { id: 147, name: 'New York Yankees', abbreviation: 'NYY' },
                    wins: 95,
                    losses: 67,
                    winningPercentage: '.586',
                    divisionRank: '1'
                },
                {
                    team: { id: 111, name: 'Boston Red Sox', abbreviation: 'BOS' },
                    wins: 88,
                    losses: 74,
                    winningPercentage: '.540',
                    divisionRank: '2',
                },
            ],
        },
    ],
};

describe('normalizeStandings', () => {
    it('flattens division records into a team list', () => {
        const result = normalizeStandings(mockData as any);
        expect(result).toHaveLength(2);
    });

    it('maps all team fields correctly', () => {
        const [nyy] = normalizeStandings(mockData as any);
        expect(nyy.teamId).toBe(147);
        expect(nyy.teamName).toBe('New York Yankees');
        expect(nyy.abbreviation).toBe('NYY');
        expect(nyy.wins).toBe(95);
        expect(nyy.losses).toBe(67);
        expect(nyy.pct).toBe('.586');
        expect(nyy.divisionRank).toBe('1');
    });

    it('falls back to emtpy string for missing abbreviation', () => {
        const noAbbrev = {
    records: [
      {
        division: { id: 201, name: 'AL East' },
        teamRecords: [
          {
            team: { id: 1, name: 'Test Team' },
            wins: 1,
            losses: 1,
            winningPercentage: '.500',
            divisionRank: '1',
          },
        ],
      },
    ],
  };
        const [team] = normalizeStandings(noAbbrev as any);
        expect(team.abbreviation).toBe('');
    });
});