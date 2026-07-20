import { Link, useLocation } from 'react-router-dom'
import { Search, BarChart2, GitCompareArrows, Shield, Star } from 'lucide-react'

const TABS = [
    { label: 'Search', icon: Search, path: '/' },
    { label: 'Leaders', icon: BarChart2, path: '/leaders' },
    { label: 'Compare', icon: GitCompareArrows, path: '/compare' },
    { label: 'Teams', icon: Shield, path: '/teams' },
    { label: 'Watchlist', icon: Star, path: '/watchlist' },
]

export default function BottomNav() {
    const { pathname } = useLocation()

    function isActive(path: string) {
        if (path === '/') return pathname === '/'
        return pathname.startsWith(path)
    }

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 block sm:hidden bg-canvas border-t border-border h-14">
            <div className="flex items-stretch h-full">
                {TABS.map(({ label, icon: Icon, path }) => (
                    <Link
                        key={path}
                        to={path}
                        className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
                            isActive(path) ? 'text-accent' : 'text-ink-muted'
                        }`}
                        >
                            <Icon size={20}
                            strokeWidth={isActive(path) ? 2.25 : 1.75} />
                            <span className="text-2xs font-semibold">{label}</span>
                        </Link>
                ))}
            </div>
        </nav>
    )
}