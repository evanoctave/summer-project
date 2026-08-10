import { useState } from 'react';

interface Props {
  id: number;
  name: string;
  sizeClass: string;
  className?: string;
  fallback: React.ReactNode;
}

export default function Headshot({ id, name, sizeClass, className = '', fallback }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center ${sizeClass} ${className}`}>
      {failed ? (
        fallback
      ) : (
        <img
          src={`https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/${id}/headshot/67/current`}
          alt={name}
          className="w-full h-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
