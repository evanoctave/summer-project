import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import Hero from '../components/Hero'
import Scoreboard from '../components/Scoreboard'
import TrendingStrip from '../components/TrendingStrip'
import Reveal from '../components/motion/Reveal'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { todayEastern } from '../lib/formatters'

export default function HomePage({ season }: { season: string }) {
    const navigate = useNavigate()
    const [gameCount, setGameCount] = useState<number | null>(null)
    useDocumentTitle(null)

    return (
        <>
            <Hero onPlayerSelect={(player) => navigate(`/player/${player.id}`)} />

            <div className="max-w-8xl mx-auto px-5 sm:px-8 pb-16 flex flex-col gap-12">
                {gameCount !== 0 && (
                    <Reveal>
                        <Scoreboard date={todayEastern()} onCount={setGameCount} />
                    </Reveal>
                )}
                <Reveal delay={60}>
                    <TrendingStrip season={season} />
                </Reveal>
            </div>
        </>
    )
}
