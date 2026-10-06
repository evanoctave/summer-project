import { Children, cloneElement, isValidElement, ReactNode, CSSProperties, ElementType } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  /** Gap between successive children, ms. */
  step?: number;
  /** Delay before the first child, ms. */
  base?: number;
  as?: ElementType;
  style?: CSSProperties;
}

/**
 * Cascades its direct children in with a rising fade. Each child receives a
 * `--i` custom property; the CSS turns that into an animation delay.
 */
export default function Stagger({ children, className = '', step = 45, base = 0, as: Tag = 'div', style }: Props) {
  let i = 0;
  const kids = Children.map(children, (child) => {
    if (!isValidElement<{ style?: CSSProperties }>(child)) return child;
    const idx = i++;
    return cloneElement(child, {
      style: { ...(child.props.style ?? {}), ['--i' as string]: idx },
    });
  });
  return (
    <Tag
      className={`stagger ${className}`}
      style={{ ...style, ['--stagger-step' as string]: `${step}ms`, ['--stagger-base' as string]: `${base}ms` }}
    >
      {kids}
    </Tag>
  );
}
