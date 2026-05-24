export function calcKPctHitting(k: number, ab: number, bb: number): number | null {
    const pa = ab + bb;
    if (pa === 0) return null;
    return k / pa;
}

export function calcISO(slg: number, avg: number): number {
    return slg - avg;
}

export function calcBBPctHitting(bb: number, ab: number): number | null {
    const pa = ab + bb;
    if (pa === 0) return null;
    return bb / pa;
}

export function calcWOBA(
    bb: number,
    singles: number,
    doubles: number,
    triples: number,
    hr: number,
    ab: number
): number | null {
    const pa = ab + bb;
    if (pa === 0) return null;
    return (0.69 * bb + 0.89 * singles + 1.27 * doubles + 1.62 * triples + 2.10 * hr) / pa;
}

export function calcFIP(
    hr: number,
    bb: number,
    k: number,
    ipDecimal: number,
    constant = 3.20
): number | null {
    if (ipDecimal === 0) return null;
    return (13 * hr + 3 * bb - 2 * k) / ipDecimal + constant;
}

export function calcKPctPitching(
    k: number,
    ip: number,
    h: number,
    bb: number
): number | null {
    const bf = ip * 3 + h + bb;
    if (bf === 0) return null;
    return k / bf;
}

export function calcBBPctPitching(
    bb: number,
    ip: number,
    h: number
): number | null {
    const bf = ip * 3 + h + bb;
    if (bf === 0) return null;
    return bb / bf;
}