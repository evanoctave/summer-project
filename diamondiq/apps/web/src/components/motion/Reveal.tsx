import { ReactNode, CSSProperties } from 'react';
import { useReveal } from '../../lib/motion';

interface Props {
  children: ReactNode;
  className?: string;
  /** Milliseconds to wait after entering the viewport. */
  delay?: number;
  style?: CSSProperties;
  as?: 'div' | 'section' | 'li';
}

/** Fades and rises its children the first time they scroll into view. */
export default function Reveal({ children, className = '', delay = 0, style, as = 'div' }: Props) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  const Tag = as as 'div';
  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ ...style, ['--reveal-delay' as string]: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}
