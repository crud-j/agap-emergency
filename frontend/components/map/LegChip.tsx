import type { JSX } from 'react';
import { Hospital, MapPin } from 'lucide-react';
import { useTranslations } from '@/hooks/use-translations';
import type { TransportLeg } from '@agap/shared';
import type { LegChip as LegChipData } from '@/features/map/live-tracking';

/**
 * Route colour per leg (plan §16): the scene leg keeps the existing AGAP green, the
 * hospital leg is purple and drawn dashed, so the two are told apart at a glance.
 */
export const LEG_COLORS: Record<TransportLeg, string> = {
  TO_SCENE: '#0D6053',
  TO_FACILITY: '#7C3AED',
  AT_FACILITY: '#7C3AED',
};

/** "To scene" / "To hospital · {name}" / "At hospital · {name}". `dark` for the ETA pill. */
export function LegChip({ chip, tone = 'light' }: { chip: LegChipData; tone?: 'light' | 'dark' }): JSX.Element {
  const color = LEG_COLORS[chip.leg];
  // The leg in the reader's language; the hospital name after " · " stays as it is.
  const words = useTranslations().dispatch.leg;
  const sep = chip.label.indexOf(' · ');
  const place = sep >= 0 ? chip.label.slice(sep + 3) : null;
  const leg = chip.leg === 'TO_FACILITY' ? words.toHospital : chip.leg === 'AT_FACILITY' ? words.atHospital : words.toScene;
  const text = place ? `${leg} · ${place}` : leg;
  return (
    <span
      className={`inline-flex max-w-[260px] items-center gap-1 truncate rounded-full border px-2 py-0.5 text-xs font-semibold ${
        tone === 'dark' ? 'text-white' : ''
      }`}
      style={{
        borderColor: `${color}66`,
        background: tone === 'dark' ? `${color}55` : `${color}14`,
        ...(tone === 'light' && { color }),
      }}
      title={text}
    >
      {/* A pin for the scene leg, a hospital for the hospital legs: the word isn't the only clue. */}
      {chip.leg === 'TO_SCENE' ? (
        <MapPin size={12} className="shrink-0" aria-hidden="true" />
      ) : (
        <Hospital size={12} className="shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">{text}</span>
    </span>
  );
}
