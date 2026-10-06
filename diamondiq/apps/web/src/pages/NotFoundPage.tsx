import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import LogoMark from '../components/Logo';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="max-w-xl mx-auto px-5 py-24 text-center animate-rise">
      <LogoMark size={40} className="text-border-strong mx-auto mb-5" />
      <p className="eyebrow mb-2">Strike three</p>
      <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink mb-3">
        That page doesn't exist
      </h1>
      <p className="text-sm text-ink-secondary mb-7">
        The link may be stale, or the player ID isn't one the MLB Stats API knows.
      </p>
      <div className="flex items-center justify-center gap-3">
        <Link to="/" className="btn-primary">Search players</Link>
        <Link to="/teams" className="btn-secondary">Standings</Link>
      </div>
    </div>
  );
}
