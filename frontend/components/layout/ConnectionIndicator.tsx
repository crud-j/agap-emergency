'use client';

import type { JSX } from 'react';
import { cn } from '@/lib/utils';
import type { WsState } from '@/lib/use-ws-state';

interface ConnectionIndicatorProps {
  state: WsState;
  queuedCount?: number;
  className?: string;
  /** Words to use instead of Live / Connecting… / Offline, e.g. in the reader's language. */
  labels?: { live: string; connecting: string; offline: string };
}

export function ConnectionIndicator({ state, queuedCount, className, labels }: ConnectionIndicatorProps): JSX.Element {
  const words = labels ?? { live: 'Live', connecting: 'Connecting…', offline: 'Offline' };
  const label =
    state === 'connected' ? words.live
    : state === 'connecting' ? words.connecting
    : queuedCount ? `${words.offline} · ${queuedCount} queued`
    : words.offline;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold select-none',
        state === 'connected'  && 'bg-agap-greenSoft text-agap-green',
        state === 'connecting' && 'bg-agap-amberSoft text-agap-amber',
        state === 'offline'    && 'bg-agap-dangerSoft text-agap-danger',
        className,
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          state === 'connected'  && 'bg-agap-green',
          state === 'connecting' && 'animate-pulse bg-agap-amber',
          state === 'offline'    && 'bg-agap-danger',
        )}
      />
      {label}
    </div>
  );
}
