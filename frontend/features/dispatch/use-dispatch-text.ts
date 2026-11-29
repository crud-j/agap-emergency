'use client';

import { useMemo } from 'react';
import { useTranslations } from '@/hooks/use-translations';
import { titleCase } from '@/lib/incident-format';

/**
 * Live Dispatch words in the language picked with the EN / FIL toggle
 * (lib/i18n/translations.ts → `dispatch`), plus lookups for the enum values the
 * screen shows. Server messages (errors, unit rationale) stay as the server sent them.
 */
export function useDispatchText() {
  const t = useTranslations().dispatch;
  return useMemo(
    () => ({
      ...t,
      categoryName: (category?: string | null) => t.category[category ?? ''] ?? titleCase(category ?? 'OTHER'),
      priorityName: (priority?: string | null) => t.priority[priority ?? ''] ?? (priority ?? '—'),
      statusName: (status?: string | null) => t.status[status ?? ''] ?? titleCase(status ?? '—'),
      unitTypeName: (type?: string | null) => t.unitType[type ?? ''] ?? titleCase(type ?? 'OTHER'),
      reasonName: (code: string) => t.changeReason[code] ?? code,
    }),
    [t],
  );
}

export type DispatchText = ReturnType<typeof useDispatchText>;
