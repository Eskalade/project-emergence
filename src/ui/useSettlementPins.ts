import { useState } from 'react';
import {
  campBuildings,
  type CampResource,
  type CampBuildingId,
} from '../content/settlement';
import { stockGroups } from './settlementLayout';

const key = 'emergence/settlement-pins/v1';
type Pin = CampResource | CampBuildingId;
const allowed = new Set<Pin>([
  ...Object.values(stockGroups).flat(),
  ...campBuildings.map((b) => b.id),
]);
function read(): Pin[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved)
      ? Array.from(new Set<Pin>(saved.filter((p) => allowed.has(p))))
      : [];
  } catch {
    return [];
  }
}
// Device preferences only. Never write into a campaign or its recovery slots.
export function useSettlementPins() {
  const [pins, setPins] = useState(read);
  function toggle(id: Pin) {
    const next = pins.includes(id)
      ? pins.filter((p) => p !== id)
      : [...pins, id];
    setPins(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Still usable for this session. */
    }
  }
  return { pins, toggle };
}
