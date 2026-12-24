import type { HumanCamp } from '../engine/campaign';
import type { CampResource, CampBuildingId } from '../content/settlement';

export function settlementStage(camp: HumanCamp) {
  if (!camp.settlementProgress?.villageEstablished) return 'Human camp';
  const built = (id: CampBuildingId) => (camp.buildings[id] ?? 0) > 0;
  if (camp.orbit?.labs) return 'Spacefaring City';
  if (built('human.computer_centre')) return 'Information City';
  if (built('human.semiconductor_fab')) return 'Modern City';
  if (built('human.steam_engine') || built('human.power_plant'))
    return 'Industrial City';
  if (built('human.library') || built('human.metal_works')) return 'City';
  if (built('human.kiln') || built('human.brick_house')) return 'Town';
  return 'Village';
}

export const stockGroups: Record<string, CampResource[]> = {
  Essentials: ['food', 'wood', 'stone', 'knowledge'],
  Materials: ['bricks', 'charcoal', 'lime', 'concrete', 'fibre'],
  Manufactured: [
    'iron',
    'lumber',
    'steel',
    'parts',
    'paper',
    'books',
    'instruments',
    'bearings',
    'rails',
    'motors',
    'briquettes',
    'relays',
    'circuits',
    'processors',
    'boosters',
    'payloads',
    'designs',
  ],
  Reserves: ['preserved'],
  Energy: ['mechanicalPower', 'electricalPower', 'computingPower'],
};
export const districts: Record<string, CampBuildingId[]> = {
  Housing: [
    'human.shelter',
    'human.tenement',
    'human.row_houses',
    'human.brick_house',
    'human.woven_cabin',
    'human.rubble_house',
    'human.rebar_yard',
  ],
  'Food & reserves': [
    'human.farm',
    'human.granary',
    'human.cold_store',
    'human.drying_rack',
    'human.smokehouse',
    'human.cellar',
  ],
  'Resources & storage': [
    'human.wood_camp',
    'human.stone_camp',
    'human.storeyard',
    'human.storehouse',
    'human.stone_store',
  ],
  Knowledge: [
    'human.education_line',
    'human.hearth',
    'human.workshop',
    'human.archive',
    'human.computer_centre',
    'human.design_studio',
    'human.data_archive',
    'human.library',
    'human.paper_mill',
    'human.school',
    'human.printing_press',
    'human.university',
    'human.clinic',
    'human.society',
    'human.laboratory',

    'human.instrument_works',
    'human.meeting_hall',
  ],
  Aerospace: [
    'human.aerospace_line',
    'human.rocket_works',
    'human.integration_lab',
    'human.launch_pad',
    'human.tracking_array',
  ],
  Industry: [
    'human.electronics_line',
    'human.precision_line',
    'human.metallurgy_line',
    'human.timber_line',
    'human.kiln',
    'human.telegraph_office',
    'human.electronics_works',
    'human.control_room',
    'human.rolling_mill',
    'human.fuel_press',
    'human.factory',
    'human.assembly_line',
    'human.rail_station',
    'human.char_kiln',
    'human.lime_kiln',
    'human.cement_kiln',
    'human.concrete_mixer',
    'human.fibre_shed',
    'human.metal_works',
    'human.trading_post',
    'human.market',
    'human.river_dock',
    'human.freight_cart',
    'human.stone_road',
    'human.sawmill',
    'human.calibration_bench',
    'human.machine_shop',
    'human.steelworks',
    'human.tool_factory',
  ],
  'Power & computing': [
    'human.steam_engine',
    'human.server_rack',
    'human.aux_generator',
    'human.motor_hall',
    'human.power_plant',
    'human.semiconductor_fab',
  ],
};
export type View =
  'City' | 'Research' | 'Industry' | 'People' | 'Trade' | 'Policies' | 'Space';
