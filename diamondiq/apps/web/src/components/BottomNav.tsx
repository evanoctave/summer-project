import { Link, useLocation } from 'react-router-dom'
import { Search, BarChart2, GitCompareArrows, Shield, Star, CalendarDays } from 'lucide-react'

const TABS = [
    { label: 'Search', icon: Search, path: '/' },
    { label: 'Scores', icon: CalendarDays, path: '/scores' },
    { label: 'Leaders', icon: BarChart2, path: '/leaders' },
    { label: 'Teams', icon: Shield, path: '/teams' },
    { label: 'Compare', icon: GitCompareArrows, path: '/compare' },
    { label: 'Watch', icon: Star, path: '/watchlist' },
]

export default function BottomNav() {
    const { pathname } = useLocation()

    function isActive(path: string) {
        if (path === '/') return pathname === '/' || pathname.startsWith('/player')
        return pathname.startsWith(path)
    }

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 block md:hidden bg-white/90 backdrop-blur-md border-t border-border h-14" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
            <div className="flex items-stretch h-full">
                {TABS.map(({ label, icon: Icon, path }) => {
                    const active = isActive(path)
                    return (
                        <Link
                            key={path}
                            to={path}
                            aria-current={active ? 'page' : undefined}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-200 relative ${
                                active ? 'text-accent' : 'text-ink-muted'
                            }`}
                        >
                            <span className={`absolute top-0 h-0.5 w-8 rounded-full bg-accent transition-transform duration-300 ${active ? 'scale-x-100' : 'scale-x-0'}`} style={{ transitionTimingFunction: 'var(--ease-out)' }} aria-hidden />
                            <Icon size={20} strokeWidth={active ? 2.25 : 1.75} className={`transition-transform duration-300 ${active ? '-translate-y-px' : ''}`} />
                            <span className="text-2xs font-semibold">{label}</span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
