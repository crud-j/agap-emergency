import { ResourceType } from '@agap/shared';
import { Ambulance, Bike, Construction, FireExtinguisher, RadioTower, Ship, Truck, type LucideIcon } from 'lucide-react';
import { titleCase } from '@/lib/incident-format';

/** One picture per unit type, so an ambulance, a boat and a fire truck don't all look like a truck. */
const RESOURCE_TYPE_ICON: Record<ResourceType, LucideIcon> = {
  [ResourceType.AMBULANCE]:            Ambulance,
  [ResourceType.FIRE_TRUCK]:           FireExtinguisher,
  [ResourceType.RESCUE_TRUCK]:         Truck,
  [ResourceType.RESCUE_BOAT]:          Ship,
  [ResourceType.CLEARING_EQUIPMENT]:   Construction,
  [ResourceType.MOTORCYCLE_RESPONDER]: Bike,
  [ResourceType.COMMAND_VEHICLE]:      RadioTower,
  [ResourceType.OTHER]:                Truck,
};

export function resourceTypeIcon(type?: string | null): LucideIcon {
  return RESOURCE_TYPE_ICON[type as ResourceType] ?? Truck;
}

/** Exactly the database's resource_type values (shared enum), in picker order. */
export const RESOURCE_TYPES: readonly ResourceType[] = Object.values(ResourceType);

/** Name and the kind of call each unit type is for, as the Registry's type picker shows them. */
const RESOURCE_TYPE_INFO: Record<ResourceType, { label: string; hint: string }> = {
  [ResourceType.AMBULANCE]:            { label: 'Ambulance',            hint: 'Medical and trauma' },
  [ResourceType.FIRE_TRUCK]:           { label: 'Fire truck',           hint: 'Fire and industrial' },
  [ResourceType.RESCUE_TRUCK]:         { label: 'Rescue truck',         hint: 'Road and technical rescue' },
  [ResourceType.RESCUE_BOAT]:          { label: 'Rescue boat',          hint: 'Flood operations' },
  [ResourceType.CLEARING_EQUIPMENT]:   { label: 'Clearing equipment',   hint: 'Debris and road clearing' },
  [ResourceType.MOTORCYCLE_RESPONDER]: { label: 'Motorcycle responder', hint: 'First response through traffic' },
  [ResourceType.COMMAND_VEHICLE]:      { label: 'Command vehicle',      hint: 'Incident command post' },
  [ResourceType.OTHER]:                { label: 'Other',                hint: 'Any other unit or equipment' },
};

export function resourceTypeLabel(type: string): string {
  return RESOURCE_TYPE_INFO[type as ResourceType]?.label ?? titleCase(type);
}

export function resourceTypeHint(type: string): string {
  return RESOURCE_TYPE_INFO[type as ResourceType]?.hint ?? '';
}
