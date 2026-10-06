import { useEffect } from 'react';

const SUFFIX = 'Basevolytics';

/** Sets the tab title for the page; restores the default on unmount. */
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · ${SUFFIX}` : `${SUFFIX} — MLB Player Analytics`;
    return () => {
      document.title = `${SUFFIX} — MLB Player Analytics`;
    };
  }, [title]);
}
