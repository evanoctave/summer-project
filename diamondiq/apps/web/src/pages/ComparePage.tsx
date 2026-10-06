import ComparePlayers from '../components/ComparePlayers'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import type { StatGroup } from '../lib/types'

export default function ComparePage({ season, group }: { season: string; group: StatGroup }) {
    useDocumentTitle('Head to head')
    return (
        <div className="max-w-8xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
            <div className="mb-2 animate-rise">
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
                    Head to head
                </h1>
                <p className="text-sm text-ink-muted mt-2">
                    Pick two players to see who holds the edge, category by category. The URL is shareable.
                </p>
            </div>

            <ComparePlayers defaultPlayerA={null} season={season} group={group} />
        </div>
    )
}
