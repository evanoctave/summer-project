import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Express 4 does not catch errors thrown in async handlers: a throwing `schema.parse(req.query)`
// becomes an unhandled rejection and kills the whole API process. Routes must use safeParse.
describe('route query validation', () => {
  it('never uses throwing schema.parse on request input', () => {
    const dir = join(__dirname, '..', 'routes');
    for (const f of readdirSync(dir)) {
      const src = readFileSync(join(dir, f), 'utf8');
      expect(src, f).not.toMatch(/schema\.parse\(req\./);
    }
  });
});
