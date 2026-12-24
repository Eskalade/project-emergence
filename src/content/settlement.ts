import type { Product } from './manufacturing';
export const CAMP = {
  stepMs: 250,
  foodPerPerson: 0.1,
  foragingPerWorker: 0.4,
  farmingPerWorker: 0.65,
  woodPerWorker: 0.25,
  improvedWoodPerWorker: 0.4,
  stonePerWorker: 0.16,
  observingPerWorker: 0.08,
  studyingPerWorker: 0.16,
  foodCap: 120,
  granaryFoodCap: 300,
  woodCap: 100,
  stoneCap: 80,
  knowledgeCap: 50,
  arrivalMs: 45000,
  arrivalFood: 10,
  baseHousing: 6,
  shelterHousing: 2,
  costGrowth: 1.15,
} as const;
// Track B: village upkeep. Every settled structure beyond shelter and the food
// backbone (housing + food production/storage, which are fed through per-capita
// demand) and the meeting hall itself carries a small running Food upkeep, so
// growth and specialization raise the food floor even when the player is not
// watching — the "you solved food, then it bites again" pressure. Tunable and
// kept small so expansion is a slow ramp, not a wall.
export const foodBuildingUpkeep = 0.02;
export const FOOD_UPKEEP_EXEMPT: ReadonlySet<CampBuildingId> = new Set([
  'human.shelter',
  'human.row_houses',
  'human.brick_house',
  'human.rubble_house',
  'human.woven_cabin',
  'human.farm',
  'human.granary',
  'human.drying_rack',
  'human.smokehouse',
  'human.cellar',
  'human.meeting_hall',
]);
export type CampResource =
  | Product
  | 'food'
  | 'wood'
  | 'stone'
  | 'knowledge'
  | 'bricks'
  | 'preserved'
  | 'fibre'
  | 'charcoal'
  | 'lime'
  | 'concrete'
  | 'mechanicalPower'
  | 'electricalPower'
  | 'computingPower';
export type CampJob =
  | 'foraging'
  | 'woodcutting'
  | 'stoneworking'
  | 'farming'
  | 'observing'
  | 'studying';
export const campJobs: { id: CampJob; name: string }[] = [
  { id: 'foraging', name: 'Foragers' },
  { id: 'woodcutting', name: 'Woodcutters' },
  { id: 'stoneworking', name: 'Stoneworkers' },
  { id: 'farming', name: 'Farmers' },
  { id: 'observing', name: 'Observer' },
  { id: 'studying', name: 'Study' },
];
export type CampBuildingId =
  | 'human.timber_line'
  | 'human.metallurgy_line'
  | 'human.precision_line'
  | 'human.education_line'
  | 'human.electronics_line'
  | 'human.aerospace_line'
  | 'human.rocket_works'
  | 'human.integration_lab'
  | 'human.launch_pad'
  | 'human.tracking_array'
  | 'human.telegraph_office'
  | 'human.electronics_works'
  | 'human.computer_centre'
  | 'human.design_studio'
  | 'human.server_rack'
  | 'human.control_room'
  | 'human.data_archive'
  | 'human.fuel_press'
  | 'human.aux_generator'
  | 'human.rolling_mill'
  | 'human.rail_station'
  | 'human.factory'
  | 'human.motor_hall'
  | 'human.cold_store'
  | 'human.tenement'
  | 'human.assembly_line'
  | 'human.freight_cart'
  | 'human.stone_road'
  | 'human.market'
  | 'human.river_dock'
  | 'human.trading_post'
  | 'human.sawmill'
  | 'human.steelworks'
  | 'human.machine_shop'
  | 'human.row_houses'
  | 'human.tool_factory'
  | 'human.instrument_works'
  | 'human.shelter'
  | 'human.wood_camp'
  | 'human.hearth'
  | 'human.stone_camp'
  | 'human.farm'
  | 'human.granary'
  | 'human.workshop'
  | 'human.meeting_hall'
  | 'human.storeyard'
  | 'human.archive'
  | 'human.kiln'
  | 'human.brick_house'
  | 'human.storehouse'
  | 'human.paper_mill'
  | 'human.school'
  | 'human.printing_press'
  | 'human.university'
  | 'human.clinic'
  | 'human.society'
  | 'human.calibration_bench'
  | 'human.laboratory'
  | 'human.library'
  | 'human.drying_rack'
  | 'human.smokehouse'
  | 'human.cellar'
  | 'human.fibre_shed'
  | 'human.woven_cabin'
  | 'human.char_kiln'
  | 'human.metal_works'
  | 'human.stone_store'
  | 'human.rubble_house'
  | 'human.lime_kiln'
  | 'human.cement_kiln'
  | 'human.concrete_mixer'
  | 'human.rebar_yard'
  | 'human.steam_engine'
  | 'human.power_plant'
  | 'human.semiconductor_fab';
export type DiscoveryId =
  | 'human.rocketry'
  | 'human.avionics'
  | 'human.orbital_flight'
  | 'human.telemetry'
  | 'human.docking'
  | 'human.deep_space'
  | 'human.telegraphy'
  | 'human.relay_logic'
  | 'human.printed_circuits'
  | 'human.stored_program'
  | 'human.microprocessors'
  | 'human.parallel_computing'
  | 'human.computer_aided_design'
  | 'human.programmable_control'
  | 'human.digital_archiving'
  | 'human.numerical_control'
  | 'human.mechanical_saws'
  | 'human.precision_turning'
  | 'human.fuel_pressing'
  | 'human.rail_rolling'
  | 'human.railways'
  | 'human.factory_system'
  | 'human.electric_drives'
  | 'human.refrigeration'
  | 'human.urban_wiring'
  | 'human.mass_production'
  | 'human.lab_power'
  | 'human.reserve_planning'
  | 'human.specialisation'
  | 'human.grid_storage'
  | 'human.rotational_forestry'
  | 'human.ore_dressing'
  | 'human.cartwrights'
  | 'human.roadbuilding'
  | 'human.market_days'
  | 'human.river_navigation'
  | 'human.pack_trains'
  | 'human.sawmilling'
  | 'human.steelmaking'
  | 'human.machine_tools'
  | 'human.production_planning'
  | 'human.precision_gauges'
  | 'human.stoneworking'
  | 'human.cultivation'
  | 'human.toolmaking'
  | 'human.food_storage'
  | 'human.cooperation'
  | 'human.flint_flaking'
  | 'human.cordage'
  | 'human.seed_selection'
  | 'human.oral_tradition'
  | 'human.baskets'
  | 'human.hafted_tools'
  | 'human.clay_preparation'
  | 'human.controlled_firing'
  | 'human.pottery'
  | 'human.glazed_ware'
  | 'human.faience'
  | 'human.glassmaking'
  | 'human.irrigation'
  | 'human.light_plough'
  | 'human.draft_animals'
  | 'human.heavy_plough'
  | 'human.two_field_rotation'
  | 'human.three_field_rotation'
  | 'human.selective_breeding'
  | 'human.timber_joinery'
  | 'human.tallying'
  | 'human.proto_writing'
  | 'human.shared_measures'
  | 'human.alphabet'
  | 'human.writing_materials'
  | 'human.written_records'
  | 'human.apprenticeship'
  | 'human.brick_firing'
  | 'human.masonry'
  | 'human.storehouse_design'
  | 'human.papermaking'
  | 'human.printing'
  | 'human.higher_learning'
  | 'human.mathematics'
  | 'human.medicine'
  | 'human.organisation'
  | 'human.natural_science'
  | 'human.engineering'
  | 'human.peer_review'
  | 'human.experimentation'
  | 'human.modelling'
  | 'human.scribe_training'
  | 'human.insulated_kilns'
  | 'human.bonded_brickwork'
  | 'human.mortar'
  | 'human.arches'
  | 'human.timber_trusses'
  | 'human.vault'
  | 'human.dome'
  | 'human.flying_buttress'
  | 'human.ribbed_vault'
  | 'human.drying'
  | 'human.smoking'
  | 'human.sealed_storage'
  | 'human.fermentation'
  | 'human.fibre'
  | 'human.weaving'
  | 'human.treating'
  | 'human.coppicing'
  | 'human.charcoal'
  | 'human.copper_smelting'
  | 'human.bronze_working'
  | 'human.lead_bronze'
  | 'human.iron_smelting'
  | 'human.iron_tools'
  | 'human.carbon_control'
  | 'human.crucible_steel'
  | 'human.steam_engine'
  | 'human.power_plant'
  | 'human.silicon_purification'
  | 'human.transistor'
  | 'human.lime_burning'
  | 'human.hydraulic_lime'
  | 'human.portland_cement'
  | 'human.reinforced_concrete'
  | 'human.prestress_concrete'
  | 'human.plasterwork'
  | 'human.limecrete'
  // Choose-your-tradition: parallel late chains past a literacy or iron
  // threshold — Mesoamerican terracing and chinampas, East-Asian bracket
  // carpentry, Old-World carved and written records. Same resources, different
  // tech identity; the player invests in a tradition rather than topping every
  // ladder. Content-authoring only; effects live in settlement.ts.
  | 'human.terracing'
  | 'human.chinampas'
  | 'human.dougong_bracketing'
  | 'human.pillared_halls'
  | 'human.stone_stelae'
  | 'human.codex'
  // Density headroom: the thin Preservation and Fibre ladders each take one
  // more node when more content is wanted (design doc: "one node each only if
  // density is wanted"; low priority). Content-authoring only.
  | 'human.curing'
  | 'human.tailoring';
export interface CampBuilding extends Partial<Record<Product, number>> {
  id: CampBuildingId;
  name: string;
  wood: number;
  stone?: number;
  bricks?: number;
  fibre?: number;
  concrete?: number;
  effect: string;
  maxCount?: number;
  costGrowth?: number;
  discovery?: DiscoveryId;
}
export const campBuildings: CampBuilding[] = [
  {
    id: 'human.timber_line',
    name: 'Timber Line',
    discovery: 'human.production_planning',
    effect: 'Independent queue · +15% line speed per site',
    wood: 8,
    lumber: 4,
    parts: 2,
    costGrowth: 1.6,
  },
  {
    id: 'human.metallurgy_line',
    name: 'Metallurgy Line',
    discovery: 'human.production_planning',
    effect: 'Independent queue · +15% line speed per site',
    wood: 8,
    steel: 3,
    parts: 2,
    costGrowth: 1.6,
  },
  {
    id: 'human.precision_line',
    name: 'Precision Line',
    discovery: 'human.factory_system',
    effect: 'Independent queue · +15% line speed per site',
    wood: 8,
    instruments: 2,
    bearings: 2,
    costGrowth: 1.6,
  },
  {
    id: 'human.education_line',
    name: 'Education Line',
    discovery: 'human.higher_learning',
    effect: 'Independent queue · +15% line speed per site',
    wood: 8,
    books: 2,
    instruments: 2,
    costGrowth: 1.6,
  },
  {
    id: 'human.electronics_line',
    name: 'Electronics Line',
    discovery: 'human.printed_circuits',
    effect: 'Independent queue · +15% line speed per site',
    wood: 8,
    circuits: 2,
    parts: 3,
    costGrowth: 1.6,
  },
  {
    id: 'human.aerospace_line',
    name: 'Aerospace Line',
    discovery: 'human.avionics',
    effect: 'Independent queue · +15% line speed per site',
    wood: 8,
    processors: 1,
    motors: 1,
    designs: 2,
    costGrowth: 1.6,
  },
  {
    id: 'human.rocket_works',
    name: 'Rocket Works',
    discovery: 'human.rocketry',
    effect: '+1 Booster slot',
    wood: 8,
    steel: 4,
    motors: 1,
    designs: 1,
  },
  {
    id: 'human.integration_lab',
    name: 'Integration Lab',
    discovery: 'human.avionics',
    effect: '+1 Payload slot',
    wood: 8,
    processors: 2,
    instruments: 1,
    circuits: 2,
  },
  {
    id: 'human.launch_pad',
    name: 'Launch Pad',
    discovery: 'human.orbital_flight',
    effect:
      'Launch missions \u00b7 each additional pad adds 25% preparation speed',
    wood: 8,
    concrete: 2,
    steel: 3,
    rails: 2,
  },
  {
    id: 'human.tracking_array',
    name: 'Tracking Array',
    discovery: 'human.telemetry',
    effect: 'Support one additional satellite',
    wood: 8,
    relays: 4,
    circuits: 2,
    processors: 1,
  },
  {
    id: 'human.telegraph_office',
    name: 'Telegraph Office',
    discovery: 'human.telegraphy',
    wood: 8,
    relays: 3,
    paper: 4,
    effect: '+25% dispatch speed on new land and river trips',
  },
  {
    id: 'human.electronics_works',
    name: 'Electronics Works',
    discovery: 'human.printed_circuits',
    wood: 8,
    relays: 3,
    steel: 2,
    effect: '+1 slot for printed Circuits',
  },
  {
    id: 'human.computer_centre',
    name: 'Computer Centre',
    discovery: 'human.stored_program',
    wood: 8,
    circuits: 4,
    books: 2,
    effect: '+50 Computing Power storage · +1 Study slot',
  },
  {
    id: 'human.design_studio',
    name: 'Design Studio',
    discovery: 'human.computer_aided_design',
    wood: 8,
    processors: 2,
    instruments: 2,
    effect: '+1 slot for Designs from Knowledge and Computing Power',
  },
  {
    id: 'human.server_rack',
    name: 'Server Rack',
    discovery: 'human.parallel_computing',
    wood: 8,
    processors: 2,
    circuits: 2,
    effect: '+50% Computing Power output per rack paired with a running Fab',
  },
  {
    id: 'human.control_room',
    name: 'Control Room',
    discovery: 'human.programmable_control',
    wood: 8,
    designs: 2,
    processors: 2,
    motors: 1,
    effect: 'Robotic targets · one machine per room up to facility slots',
  },
  {
    id: 'human.data_archive',
    name: 'Data Archive',
    discovery: 'human.digital_archiving',
    wood: 8,
    designs: 3,
    circuits: 2,
    effect: '+200 Knowledge and +20 Design storage',
  },

  {
    id: 'human.fuel_press',
    name: 'Fuel Press',
    discovery: 'human.fuel_pressing',
    wood: 10,
    parts: 2,
    iron: 4,
    effect: 'Press Charcoal into Briquettes · +1 slot',
  },
  {
    id: 'human.aux_generator',
    name: 'Auxiliary Generator',
    discovery: 'human.fuel_pressing',
    wood: 10,
    bearings: 2,
    steel: 3,
    effect: 'Dispatch +2 Electrical/s for 0.2 Briquettes/s',
  },
  {
    id: 'human.rolling_mill',
    name: 'Rolling Mill',
    discovery: 'human.rail_rolling',
    wood: 10,
    steel: 4,
    parts: 2,
    effect: 'Roll Rails · +1 slot',
  },
  {
    id: 'human.rail_station',
    name: 'Freight Station',
    discovery: 'human.railways',
    wood: 10,
    rails: 8,
    bearings: 2,
    effect:
      'Land trade · +4 loads and +100% base speed · use Briquettes for express freight',
  },
  {
    id: 'human.factory',
    name: 'Factory',
    discovery: 'human.factory_system',
    wood: 10,
    bearings: 4,
    steel: 4,
    lumber: 4,
    effect: '+1 Motor slot · +25% workshop speed per Factory on bulk orders',
  },
  {
    id: 'human.motor_hall',
    name: 'Motor Hall',
    discovery: 'human.electric_drives',
    wood: 10,
    motors: 1,
    steel: 2,
    effect: 'Dispatch 0.5 Electrical/s for 1 Mechanical/s',
  },
  {
    id: 'human.cold_store',
    name: 'Cold Store',
    discovery: 'human.refrigeration',
    wood: 10,
    motors: 1,
    lumber: 4,
    effect: '+60 Food storage · dispatch cooling for up to 10 people',
  },
  {
    id: 'human.tenement',
    name: 'Reinforced Apartments',
    discovery: 'human.urban_wiring',
    wood: 10,
    concrete: 4,
    steel: 3,
    effect: '+10 housing · dispatch lighting for two Observers',
  },
  {
    id: 'human.assembly_line',
    name: 'Assembly Line',
    discovery: 'human.mass_production',
    wood: 10,
    motors: 2,
    rails: 4,
    effect: 'Dispatch 1 Electrical/s for +100% workshop speed',
  },

  { id: 'human.shelter', name: 'Shelter', wood: 12, effect: '+2 housing' },
  {
    id: 'human.wood_camp',
    name: 'Wood Camp',
    wood: 10,
    effect:
      'First: Woodcutters 0.25 → 0.40/s · each extra camp: +10% of that base yield',
  },
  {
    id: 'human.hearth',
    name: 'Hearth',
    wood: 8,
    effect:
      '+1 Observer slot · 0.08 Knowledge/s when staffed · +25 Knowledge storage after the first',
    costGrowth: 1.6,
  },
  {
    id: 'human.stone_camp',
    name: 'Stone Camp',
    wood: 15,
    effect: '+2 Stoneworker slots · 0.16 Stone/s each',
    discovery: 'human.stoneworking',
  },
  {
    id: 'human.farm',
    name: 'Farm',
    wood: 18,
    stone: 6,
    effect: '+2 Farmer slots · 0.65 Food/s each',
    discovery: 'human.cultivation',
  },
  {
    id: 'human.granary',
    name: 'Granary',
    wood: 16,
    stone: 8,
    effect: '+180 Food storage per Granary',
    discovery: 'human.food_storage',
  },
  {
    id: 'human.workshop',
    name: 'Workshop',
    wood: 24,
    stone: 12,
    effect: '+1 Study slot · 0.16 Knowledge/s when staffed',
    discovery: 'human.toolmaking',
  },
  {
    id: 'human.meeting_hall',
    name: 'Meeting Hall',
    wood: 30,
    stone: 20,
    effect:
      'Establish a village: 8 people, food work and a food surplus · redirect windfalls away from full stores',
    maxCount: 1,
    discovery: 'human.cooperation',
  },
  {
    id: 'human.storeyard',
    name: 'Storeyard',
    wood: 12,
    stone: 4,
    costGrowth: 1.3,
    discovery: 'human.food_storage',
    effect: 'Wood and Stone storage ×1.6 per Storeyard · no staffing needed',
  },
  {
    id: 'human.archive',
    name: 'Archive',
    wood: 30,
    stone: 15,
    discovery: 'human.tallying',
    effect: '+50 Knowledge storage per Archive · Written Records doubles this',
  },
  {
    id: 'human.kiln',
    name: 'Kiln',
    wood: 24,
    stone: 16,
    discovery: 'human.brick_firing',
    effect: '+1 firing place · assigned Study workers tend paid brick batches',
  },
  {
    id: 'human.char_kiln',
    name: 'Char Kiln',
    wood: 24,
    stone: 16,
    discovery: 'human.charcoal',
    effect:
      '+1 charcoal place · assigned Study workers burn Wood into Charcoal, a firing ingredient',
  },
  {
    id: 'human.brick_house',
    name: 'Brick House',
    wood: 6,
    stone: 4,
    bricks: 8,
    discovery: 'human.masonry',
    effect: '+6 housing · Bonded Brickwork improves this to8',
  },
  {
    id: 'human.storehouse',
    name: 'Storehouse',
    wood: 8,
    bricks: 12,
    discovery: 'human.storehouse_design',
    effect: 'Wood, Stone and Brick storage ×1.4 per Storehouse',
  },
  {
    id: 'human.paper_mill',
    name: 'Paper Mill',
    discovery: 'human.papermaking',
    effect: '+1 Paper slot \u00b7 pulp Wood for Schools and Books',
    wood: 16,
    stone: 8,
  },
  {
    id: 'human.school',
    name: 'School',
    discovery: 'human.papermaking',
    effect:
      '+1 Study slot \u00b7 opens Printing \u00b7 pair with a Library after Printing',
    wood: 10,
    paper: 6,
  },
  {
    id: 'human.printing_press',
    name: 'Printing Press',
    discovery: 'human.printing',
    effect: '+1 Books slot \u00b7 print textbooks and journals',
    wood: 12,
    stone: 8,
    paper: 6,
  },
  {
    id: 'human.university',
    name: 'University',
    discovery: 'human.higher_learning',
    effect:
      '+2 Study slots \u00b7 +100 Knowledge capacity \u00b7 first opens five fields',
    wood: 16,
    books: 4,
    stone: 16,
  },
  {
    id: 'human.clinic',
    name: 'Teaching Clinic',
    discovery: 'human.medicine',
    effect: '+25 Food capacity \u00b7 slows starvation pressure by up to 50%',
    wood: 12,
    books: 2,
    paper: 6,
  },
  {
    id: 'human.society',
    name: 'Scientific Society',
    discovery: 'human.peer_review',
    effect:
      '+1 Observer slot \u00b7 each Society paired with a University adds 15% Study output',
    wood: 10,
    books: 4,
    paper: 12,
  },
  {
    id: 'human.calibration_bench',
    name: 'Calibration Bench',
    discovery: 'human.experimentation',
    effect:
      '+1 spare worker can join any manufacturing order · needs the original facility',
    wood: 0,
    instruments: 3,
    lumber: 6,
  },
  {
    id: 'human.laboratory',
    name: 'Laboratory',
    discovery: 'human.experimentation',
    effect:
      '+1 Study slot \u00b7 +0.2 Knowledge/s per staffed lab \u00b7 pair with a running Fab after modelling',
    wood: 0,
    books: 2,
    instruments: 3,
  },
  {
    id: 'human.library',
    name: 'Library',
    wood: 16,
    bricks: 12,
    discovery: 'human.scribe_training',
    effect:
      '+2 Study slots · +75 Knowledge capacity · opens Papermaking with Writing Materials',
  },
  {
    id: 'human.drying_rack',
    name: 'Drying Rack',
    wood: 8,
    costGrowth: 1.15,
    discovery: 'human.drying',
    effect: '+20 Preserved capacity · sun-dried: no fuel, runs on spare hands',
  },
  {
    id: 'human.smokehouse',
    name: 'Smokehouse',
    wood: 14,
    stone: 8,
    costGrowth: 1.15,
    discovery: 'human.smoking',
    effect:
      '+40 Preserved capacity · wood-fueled, staffed: balances speed and size',
  },
  {
    id: 'human.cellar',
    name: 'Cellar',
    wood: 20,
    stone: 18,
    costGrowth: 1.15,
    discovery: 'human.sealed_storage',
    effect:
      '+90 Preserved capacity · salt-cured bulk that draws across shortages',
  },
  {
    id: 'human.fibre_shed',
    name: 'Fibre Shed',
    wood: 14,
    stone: 6,
    costGrowth: 1.15,
    discovery: 'human.fibre',
    effect:
      '+60 Fibre capacity · paid batch: wood into fibre, tends on spare hands',
  },
  {
    id: 'human.woven_cabin',
    name: 'Woven Cabin',
    wood: 12,
    fibre: 8,
    costGrowth: 1.15,
    discovery: 'human.weaving',
    effect: '+6 housing · woven and warm',
  },
  {
    id: 'human.metal_works',
    name: 'Metal Works',
    wood: 20,
    stone: 20,
    costGrowth: 1.15,
    discovery: 'human.copper_smelting',
    effect: '+1 Stoneworker slot · +1 smelting slot after Ore Dressing',
  },
  {
    id: 'human.stone_store',
    name: 'Stone Stores',
    wood: 10,
    stone: 12,
    costGrowth: 1.15,
    discovery: 'human.mortar',
    effect: '+100 Stone capacity per Stone Stores',
  },
  {
    id: 'human.rubble_house',
    name: 'Rubble House',
    wood: 5,
    stone: 8,
    costGrowth: 1.15,
    discovery: 'human.mortar',
    effect: '+4 housing · Arches improve this to 6',
  },
  {
    id: 'human.lime_kiln',
    name: 'Lime Kiln',
    wood: 24,
    stone: 16,
    costGrowth: 1.15,
    discovery: 'human.lime_burning',
    effect:
      '+1 lime place · assigned Study workers burn Stone into Lime, used in plaster and lime-concrete',
  },
  {
    id: 'human.cement_kiln',
    name: 'Cement Kiln',
    wood: 32,
    stone: 24,
    bricks: 8,
    costGrowth: 1.15,
    discovery: 'human.portland_cement',
    effect: 'Enables Concrete mixing with a Mixer · +30 Concrete storage',
  },
  {
    id: 'human.concrete_mixer',
    name: 'Concrete Mixer',
    wood: 28,
    stone: 32,
    costGrowth: 1.15,
    discovery: 'human.portland_cement',
    effect: 'Mix Lime, Stone and Wood into Concrete · +30 Concrete storage',
  },
  {
    id: 'human.rebar_yard',
    name: 'Rebar / Structure Yard',
    wood: 20,
    stone: 20,
    bricks: 6,
    costGrowth: 1.15,
    discovery: 'human.reinforced_concrete',
    effect:
      '+2 housing · Iron rebar reinforces the village; reinforced structures hold more people',
  },
  {
    id: 'human.steam_engine',
    name: 'Steam Engine',
    wood: 40,
    stone: 40,
    costGrowth: 1.15,
    discovery: 'human.steam_engine',
    effect:
      'Burns Wood to make Mechanical Power and automate Woodcutting; stalls when fuel runs out',
  },
  {
    id: 'human.power_plant',
    name: 'Power Plant',
    wood: 60,
    stone: 80,
    bricks: 10,
    costGrowth: 1.15,
    discovery: 'human.power_plant',
    effect:
      'Burns Wood to generate Electrical Power that multiplies quarrying; stalls without fuel',
  },
  {
    id: 'human.semiconductor_fab',
    name: 'Semiconductor Fab',
    wood: 80,
    stone: 120,
    bricks: 40,
    concrete: 40,
    costGrowth: 1.15,
    discovery: 'human.transistor',
    effect:
      'Consumes Electrical Power after Silicon Purification to produce Computing Power that accelerates research; stalls if the power grid fails',
  },

  {
    id: 'human.sawmill',
    name: 'Sawmill',
    discovery: 'human.sawmilling',
    wood: 20,
    iron: 2,
    effect:
      '+1 milling slot · saw Wood into Lumber by hand or with Mechanical Power',
  },
  {
    id: 'human.freight_cart',
    name: 'Freight Cart',
    wood: 0,
    lumber: 6,
    iron: 2,
    discovery: 'human.cartwrights',
    effect:
      '+2 loads per trip · first cart opens Forge Valley after Steel Refining',
  },
  {
    id: 'human.stone_road',
    name: 'Stone Road',
    wood: 4,
    stone: 36,
    discovery: 'human.roadbuilding',
    effect: '+25% caravan speed per road · applies to new departures',
  },
  {
    id: 'human.market',
    name: 'Market',
    wood: 18,
    stone: 12,
    discovery: 'human.market_days',
    effect:
      'Better terms at 3 and 8 delivered loads per partner · +1 load per Market on trusted routes',
  },
  {
    id: 'human.river_dock',
    name: 'River Dock',
    wood: 12,
    lumber: 8,
    iron: 2,
    discovery: 'human.river_navigation',
    effect: '+4 barge loads · ship alongside a caravan to a different partner',
  },
  {
    id: 'human.trading_post',
    name: 'Trading Post',
    wood: 12,
    lumber: 4,
    discovery: 'human.pack_trains',
    effect: '+1 caravan load · trade Food for Iron or Stone for Charcoal',
  },
  {
    id: 'human.row_houses',
    name: 'Row Houses',
    discovery: 'human.sawmilling',
    wood: 0,
    lumber: 8,
    stone: 10,
    effect: '+8 housing · uses Lumber instead of raw Wood',
  },
  {
    id: 'human.steelworks',
    name: 'Steelworks',
    discovery: 'human.steelmaking',
    wood: 12,
    stone: 20,
    iron: 4,
    effect: '+1 steelmaking slot · refine Iron with Charcoal',
  },
  {
    id: 'human.machine_shop',
    name: 'Machine Shop',
    discovery: 'human.machine_tools',
    wood: 0,
    lumber: 4,
    steel: 2,
    effect:
      '+1 machining slot · cut Machine Parts by hand or with Mechanical Power',
  },
  {
    id: 'human.tool_factory',
    name: 'Tool Factory',
    discovery: 'human.precision_gauges',
    wood: 0,
    lumber: 6,
    parts: 4,
    effect: '+15% per factory to Farmers, Woodcutters and Stoneworkers',
  },
  {
    id: 'human.instrument_works',
    name: 'Instrument Works',
    discovery: 'human.precision_gauges',
    wood: 0,
    steel: 2,
    parts: 4,
    effect:
      '+1 Study slot · +25% per Study worker · makes Instruments after Engineering',
  },
];
export interface CampDiscovery {
  id: DiscoveryId;
  name: string;
  knowledge: number;
  effect: string;
  requires?: DiscoveryId[];
  village?: boolean;
  branch?: string;
  institution?: CampBuildingId;
  science?: string;
}
export const discoveries: CampDiscovery[] = [
  {
    id: 'human.rocketry',
    name: 'Rocket Propulsion',
    knowledge: 140,
    requires: ['human.numerical_control', 'human.railways'],
    institution: 'human.control_room',
    village: true,
    branch: 'Aerospace',
    effect: 'Rocket Works and Boosters',
    science:
      'Expelling mass accelerates a vehicle even in a vacuum. Each Booster includes its propellant.',
  },
  {
    id: 'human.avionics',
    name: 'Avionics',
    knowledge: 155,
    requires: ['human.rocketry'],
    institution: 'human.rocket_works',
    village: true,
    branch: 'Aerospace',
    effect: 'Integration Labs assemble Payloads',
    science: 'Sensors and computers guide a vehicle and record measurements.',
  },
  {
    id: 'human.orbital_flight',
    name: 'Orbital Flight',
    knowledge: 170,
    requires: ['human.avionics'],
    institution: 'human.integration_lab',
    village: true,
    branch: 'Aerospace',
    effect: 'Launch Pad and the first satellite',
    science:
      'An orbit is continuous free fall around a body. Mission times here compress preparation and travel.',
  },
  {
    id: 'human.telemetry',
    name: 'Satellite Telemetry',
    knowledge: 185,
    requires: ['human.orbital_flight'],
    institution: 'human.launch_pad',
    village: true,
    branch: 'Aerospace',
    effect: 'Tracking Arrays expand satellite coverage',
    science:
      'Radio links carry measurements to ground stations. Each satellite represents a network of instruments.',
  },
  {
    id: 'human.docking',
    name: 'Orbital Assembly',
    knowledge: 200,
    requires: ['human.telemetry'],
    institution: 'human.launch_pad',
    village: true,
    branch: 'Aerospace',
    effect: 'Send laboratory modules to orbit',
    science:
      'Vehicles match their motion before docking. Labs here improve how quickly new designs are tested.',
  },
  {
    id: 'human.deep_space',
    name: 'Deep Space Navigation',
    knowledge: 215,
    requires: ['human.docking', 'human.digital_archiving'],
    institution: 'human.launch_pad',
    village: true,
    branch: 'Aerospace',
    effect: 'Lunar survey and Mars orbiter missions',
    science:
      'Tracking radio signals helps estimate a distant spacecraft\u2019s position and velocity.',
  },
  {
    id: 'human.telegraphy',
    name: 'Electric Telegraph',
    knowledge: 80,
    requires: ['human.precision_gauges', 'human.power_plant'],
    institution: 'human.instrument_works',
    village: true,
    branch: 'Information',
    effect: 'Relays and Telegraph Offices for faster freight',
    science:
      'Electrical signals coordinate dispatch before cargo reaches a station. The game compresses coordination into travel time.',
  },
  {
    id: 'human.relay_logic',
    name: 'Relay Logic',
    knowledge: 90,
    requires: ['human.telegraphy', 'human.production_planning'],
    institution: 'human.telegraph_office',
    village: true,
    branch: 'Information',
    effect: 'Set a protected stock floor on any automatic target',
    science:
      'Relays open or close contacts in response to a signal. Here a threshold decides whether an order starts.',
  },
  {
    id: 'human.printed_circuits',
    name: 'Printed Circuits',
    knowledge: 100,
    requires: ['human.relay_logic', 'human.transistor'],
    institution: 'human.telegraph_office',
    village: true,
    branch: 'Information',
    effect: 'Electronics Works assemble Circuits',
    science:
      'Conductive tracks connect components on a board. The recipe abstracts the materials.',
  },
  {
    id: 'human.stored_program',
    name: 'Stored Programs',
    knowledge: 110,
    requires: ['human.printed_circuits', 'human.mathematics'],
    institution: 'human.electronics_works',
    village: true,
    branch: 'Information',
    effect: 'Computer Centres store more Computing Power and support Study',
    science:
      'Storing instructions in memory allows a machine to change tasks without rewiring.',
  },
  {
    id: 'human.microprocessors',
    name: 'Microprocessors',
    knowledge: 125,
    requires: ['human.stored_program', 'human.precision_turning'],
    institution: 'human.semiconductor_fab',
    village: true,
    branch: 'Information',
    effect: 'Make Processors at Semiconductor Fabs',
    science:
      'A processor integrates many logic operations on one chip. Computing Power represents testing and design work.',
  },
  {
    id: 'human.parallel_computing',
    name: 'Parallel Computing',
    knowledge: 155,
    requires: ['human.microprocessors'],
    institution: 'human.computer_centre',
    village: true,
    branch: 'Information',
    effect: 'Pair Server Racks with running Fabs to increase compute output',
    science:
      'Independent parts of a calculation can run at the same time. Coordination limits the speedup.',
  },
  {
    id: 'human.computer_aided_design',
    name: 'Computer-Aided Design',
    knowledge: 145,
    requires: ['human.microprocessors', 'human.modelling'],
    institution: 'human.computer_centre',
    village: true,
    branch: 'Information',
    effect: 'Spend Knowledge and Computing Power on Designs',
    science:
      'Digital models let engineers check dimensions and revise parts before production.',
  },
  {
    id: 'human.programmable_control',
    name: 'Programmable Control',
    knowledge: 165,
    requires: ['human.computer_aided_design', 'human.mass_production'],
    institution: 'human.design_studio',
    village: true,
    branch: 'Information',
    effect: 'Control Rooms run selected targets without spare workers',
    science:
      'Stored instructions direct machines through a sequence. A paid Design represents preparing and checking the production run.',
  },
  {
    id: 'human.digital_archiving',
    name: 'Digital Archives',
    knowledge: 180,
    requires: ['human.computer_aided_design', 'human.parallel_computing'],
    institution: 'human.design_studio',
    village: true,
    branch: 'Information',
    effect: 'Data Archives expand Knowledge and Design storage',
    science:
      'Organised digital records make designs easier to retrieve. The storage units are a game abstraction.',
  },
  {
    id: 'human.numerical_control',
    name: 'Numerical Control',
    knowledge: 195,
    requires: ['human.programmable_control', 'human.parallel_computing'],
    institution: 'human.control_room',
    village: true,
    branch: 'Information',
    effect: 'Double robotic throughput for Parts, Bearings and Motors',
    science:
      'Numerical instructions guide cutting tools along specified paths. The game also groups motor assembly with precision work.',
  },

  {
    id: 'human.mechanical_saws',
    name: 'Mechanical Saws',
    knowledge: 54,
    requires: ['human.sawmilling', 'human.machine_tools'],
    institution: 'human.sawmill',
    village: true,
    branch: 'Industrial',
    effect: 'Saw Lumber 50% faster · twice as fast beside a Watermill',
    science:
      'A crank converts rotary power into the back-and-forth motion of a saw.',
  },
  {
    id: 'human.precision_turning',
    name: 'Precision Turning',
    knowledge: 74,
    requires: ['human.precision_gauges'],
    institution: 'human.machine_shop',
    village: true,
    branch: 'Industrial',
    effect: 'Make Bearings in Machine Shops',
    science: 'Bearings support a rotating shaft while reducing friction.',
  },
  {
    id: 'human.fuel_pressing',
    name: 'Fuel Compaction',
    knowledge: 68,
    requires: ['human.precision_turning', 'human.charcoal'],
    institution: 'human.machine_shop',
    village: true,
    branch: 'Industrial',
    effect: 'Fuel Press and dispatchable Auxiliary Generators',
    science:
      'Pressing charcoal fines makes fuel easier to handle. The game abstracts the binder and generator.',
  },
  {
    id: 'human.rail_rolling',
    name: 'Rail Rolling',
    knowledge: 72,
    requires: ['human.steelmaking', 'human.steam_engine'],
    institution: 'human.steelworks',
    village: true,
    branch: 'Industrial',
    effect: 'Rolling Mills shape steel Rails',
    science: 'Rollers progressively shape hot steel into a consistent profile.',
  },
  {
    id: 'human.railways',
    name: 'Freight Railways',
    knowledge: 90,
    requires: [
      'human.rail_rolling',
      'human.roadbuilding',
      'human.precision_turning',
    ],
    institution: 'human.rolling_mill',
    village: true,
    branch: 'Industrial',
    effect: 'Freight Stations speed up future land orders',
    science:
      'Rails guide wheels and spread loads across sleepers. Stations here include track and rolling stock.',
  },
  {
    id: 'human.factory_system',
    name: 'Factory System',
    knowledge: 84,
    requires: ['human.precision_turning', 'human.production_planning'],
    institution: 'human.machine_shop',
    village: true,
    branch: 'Industrial',
    effect: 'Factories speed bulk orders and house Motor production',
    science: 'Grouping machinery lets workers share setup across a run.',
  },
  {
    id: 'human.electric_drives',
    name: 'Electric Drives',
    knowledge: 92,
    requires: ['human.factory_system', 'human.power_plant'],
    institution: 'human.factory',
    village: true,
    branch: 'Industrial',
    effect: 'Motors, Motor Halls and Grid dispatch',
    science: 'Electric motors convert current into rotary motion.',
  },
  {
    id: 'human.refrigeration',
    name: 'Mechanical Refrigeration',
    knowledge: 82,
    requires: ['human.electric_drives'],
    institution: 'human.factory',
    village: true,
    branch: 'Industrial',
    effect: 'Cold Stores reduce food losses',
    science:
      'A compressor moves heat out of storage. The game represents avoided spoilage as lower food demand.',
  },
  {
    id: 'human.urban_wiring',
    name: 'Urban Wiring',
    knowledge: 88,
    requires: ['human.electric_drives', 'human.reinforced_concrete'],
    institution: 'human.factory',
    village: true,
    branch: 'Industrial',
    effect: 'Reinforced Apartments support evening observation',
    science:
      'Lighting extends useful hours. Housing remains available during outages.',
  },
  {
    id: 'human.mass_production',
    name: 'Moving Assembly Lines',
    knowledge: 110,
    requires: ['human.electric_drives', 'human.rail_rolling'],
    institution: 'human.factory',
    village: true,
    branch: 'Industrial',
    effect: 'Assembly Lines accelerate active workshop orders',
    science: 'Standard parts move between workstations in sequence.',
  },
  {
    id: 'human.lab_power',
    name: 'Electric Instruments',
    knowledge: 98,
    requires: ['human.electric_drives', 'human.experimentation'],
    institution: 'human.laboratory',
    village: true,
    branch: 'Industrial',
    effect: 'Dispatch electricity to staffed Laboratories',
    science: 'Stable power supports repeated measurements.',
  },

  {
    id: 'human.stoneworking',
    name: 'Stoneworking',
    knowledge: 3,
    effect: 'Unlock Stone Camps and Stoneworkers',
  },
  {
    id: 'human.cultivation',
    name: 'Cultivation',
    knowledge: 6,
    effect: 'Unlock Farms: more food from fewer workers',
  },
  {
    id: 'human.toolmaking',
    name: 'Toolmaking',
    knowledge: 8,
    effect: 'Unlock a Workshop for faster study',
  },
  {
    id: 'human.food_storage',
    name: 'Food Storage',
    knowledge: 5,
    effect: 'Unlock a Granary for a larger food buffer',
  },
  {
    id: 'human.cooperation',
    name: 'Cooperation',
    knowledge: 8,
    effect: 'Unlock a Meeting Hall to establish your village',
  },
  {
    id: 'human.flint_flaking',
    name: 'Flint Flaking',
    knowledge: 6,
    effect: 'Foragers \u00d72 Food',
    requires: ['human.stoneworking'],
    village: true,
    branch: 'Tools',
    science:
      'Striking suitable stone detaches flakes with sharp cutting edges. This models refining an existing toolkit, not the invention of tools.',
  },
  {
    id: 'human.cordage',
    name: 'Twisted Cordage',
    knowledge: 8,
    effect: 'Woodcutters +25% output \u00b7 opens Basketry',
    requires: ['human.toolmaking'],
    village: true,
    branch: 'Containers',
    science:
      'Opposing twists lock plant fibres together through friction, making longer, stronger cords for carrying and binding.',
  },
  {
    id: 'human.seed_selection',
    name: 'Seed Selection',
    knowledge: 10,
    effect: 'Farmers \u00d72 Food',
    requires: ['human.cultivation'],
    village: true,
    branch: 'Food',
    science:
      'Repeatedly saving seed can alter crop populations over generations. The instant yield change compresses that long process.',
  },
  {
    id: 'human.oral_tradition',
    name: 'Shared Teaching',
    knowledge: 8,
    effect: 'Observers +50% Knowledge \u00b7 opens Tallying',
    requires: ['human.cooperation'],
    village: true,
    branch: 'Knowledge',
    science:
      'People transmitted skills long before writing. The village gate represents organised teaching here, not its historical origin.',
  },
  {
    id: 'human.baskets',
    name: 'Basketry',
    knowledge: 12,
    effect: 'Wood and Stone storage \u00d72 \u00b7 existing Storeyards benefit',
    requires: ['human.cordage'],
    village: true,
    branch: 'Containers',
    science:
      'Interlaced plant materials make containers for carrying and storing goods. Perishable materials survive unevenly in archaeology.',
  },
  {
    id: 'human.hafted_tools',
    name: 'Hafted Tools',
    knowledge: 16,
    effect: 'Stoneworkers \u00d72 Stone \u00b7 opens Timber Joinery',
    requires: ['human.flint_flaking', 'human.cordage'],
    village: true,
    branch: 'Tools',
    science:
      'Attaching a working edge to a handle improves leverage and control. Techniques and binding materials varied.',
  },
  {
    id: 'human.clay_preparation',
    name: 'Clay Preparation',
    knowledge: 12,
    effect: 'Wood and Stone storage +25% \u00b7 opens Controlled Firing',
    requires: ['human.stoneworking'],
    village: true,
    branch: 'Containers',
    science:
      'Removing inclusions and working clay helps shape vessels. Its storage effect represents improved containers; Clay is not a separate stock here.',
  },
  {
    id: 'human.controlled_firing',
    name: 'Controlled Firing',
    knowledge: 18,
    effect: 'Study workers +25% Knowledge \u00b7 opens Pottery',
    requires: ['human.clay_preparation'],
    village: true,
    branch: 'Containers',
    science:
      'Heating shaped clay causes lasting physical and chemical changes. The study bonus models organised practical trials, not an archaeological measurement.',
  },
  {
    id: 'human.pottery',
    name: 'Pottery Vessels',
    knowledge: 24,
    effect: 'Granary capacity \u00d72 \u00b7 Wood and Stone storage \u00d72',
    requires: ['human.controlled_firing'],
    village: true,
    branch: 'Containers',
    science:
      'Fired clay makes durable containers. Pottery existed among some hunter-gatherers before farming; this game is not a universal sequence.',
  },
  {
    id: 'human.glazed_ware',
    name: 'Glazed Ware',
    knowledge: 30,
    effect:
      'Glazed interiors are watertight and pest-proof · Wood and Stone storage ×1.25',
    requires: ['human.pottery'],
    village: true,
    branch: 'Containers',
    science:
      'A glaze of melted silica seals fired clay, letting jars and bins hold grain, oil and wine without leakage or pests. The storage gain models that tighter container, not a measured historical yield.',
  },
  {
    id: 'human.faience',
    name: 'Faience',
    knowledge: 36,
    effect:
      'Fired silica beads and liners extend that seal · Wood and Stone storage ×1.25',
    requires: ['human.glazed_ware'],
    village: true,
    branch: 'Containers',
    science:
      'Glazed quadrilaterals of crushed quartz form a blue-green glassy body used for beads, tiles and small containers. The storage gain models a finer, more uniform liner, not a universal technique.',
  },
  {
    id: 'human.glassmaking',
    name: 'Glassmaking',
    knowledge: 44,
    effect:
      'Glass vessels and glazing lose almost nothing · Wood and Stone storage ×1.35',
    requires: ['human.faience'],
    village: true,
    branch: 'Containers',
    science:
      'Melting sand with a soda flux at high heat makes glass — clear vessels, windows and bright glazes. It loses virtually nothing to permeation, so storage holds best; furnaces and timing set the product, and this models one such workshop.',
  },
  {
    id: 'human.irrigation',
    name: 'Irrigation Channels',
    knowledge: 32,
    effect: 'Farmers +50% Food while at least one Stoneworker is supplied',
    requires: ['human.seed_selection', 'human.pottery'],
    village: true,
    branch: 'Food',
    science:
      'Channels redirect water to crops. The staffed Stoneworker condition is a simplified maintenance choice, not a universal labour rule.',
  },
  {
    id: 'human.light_plough',
    name: 'The Plough',
    knowledge: 16,
    effect: 'Farmers +20% Food · a plough breaks and turns the soil',
    requires: ['human.seed_selection'],
    village: true,
    branch: 'Food',
    science:
      'A mouldboard plough cuts, lifts and turns the turf that a digging stick cannot. The gain models the deeper, aerated seedbed the plough prepares, not a measured historical yield.',
  },
  {
    id: 'human.draft_animals',
    name: 'Draft Animals',
    knowledge: 22,
    effect: 'Farmers +20% Food · oxen and horses pull the plough',
    requires: ['human.light_plough'],
    village: true,
    branch: 'Food',
    science:
      'Traction animals hauled the plough and hauled the harvest, converting stored grain into field power. The gain models that muscle behind the tool, not a single domestication site.',
  },
  {
    id: 'human.heavy_plough',
    name: 'Heavy Plough',
    knowledge: 28,
    effect: 'Farmers +50% Food · the iron-share plough turns heavy soils',
    requires: ['human.draft_animals', 'human.iron_tools'],
    village: true,
    branch: 'Food',
    science:
      'A reinforced iron share and drawn plough opened the dense, wet soils of northern Europe that ard hoeing could not. The Metals prerequisite models the iron share this needs; housing and yield values are abstractions.',
  },
  {
    id: 'human.two_field_rotation',
    name: 'Two-Field Rotation',
    knowledge: 36,
    effect: 'Farmers +20% Food · a field is laid down in fallow each year',
    requires: ['human.heavy_plough'],
    village: true,
    branch: 'Food',
    science:
      'Splitting arable into two fields, one of them fallow, let the soil recover while still cropping most of the land each year. The gain models that restored fertility, not a universal calendar.',
  },
  {
    id: 'human.three_field_rotation',
    name: 'Three-Field Rotation',
    knowledge: 42,
    effect: 'Farmers +25% Food · spring, autumn and fallow cycle with legumes',
    requires: ['human.two_field_rotation'],
    village: true,
    branch: 'Food',
    science:
      'Spring and autumn crops with a fallow, later legumes in the spring turn, fed more people from the same acres and fixed the nitrogen-rich beans and peas. The gain models that sustained fertility, a regional convention.',
  },
  {
    id: 'human.selective_breeding',
    name: 'Selective Breeding',
    knowledge: 48,
    effect: 'Farmers +20% Food · breeding stronger draft and herd livestock',
    requires: ['human.three_field_rotation'],
    village: true,
    branch: 'Food',
    science:
      'Choosing which animals breed concentrates strength, fleece and milk over generations. The gain models the better draft and herd stock that sustained surplus, not a single invented technique.',
  },
  {
    id: 'human.timber_joinery',
    name: 'Timber Joinery',
    knowledge: 20,
    effect: 'Shelters house 4 instead of 2 \u00b7 existing Shelters improve',
    requires: ['human.hafted_tools'],
    village: true,
    branch: 'Tools',
    science:
      'Shaping and fitting timbers supports larger structures. Housing values are abstractions, not measured historical yields.',
  },
  {
    id: 'human.tallying',
    name: 'Tally Keeping',
    knowledge: 16,
    effect: 'Unlock Archives: repeatable Knowledge storage',
    requires: ['human.oral_tradition'],
    village: true,
    branch: 'Knowledge',
    science:
      'Marks and counters can track quantities without encoding spoken language. Tallying and writing are distinct capabilities.',
  },
  {
    id: 'human.proto_writing',
    name: 'Proto-Writing',
    knowledge: 22,
    effect: 'Observers ×1.25 Knowledge · durable records enlarge storage',
    requires: ['human.tallying'],
    village: true,
    branch: 'Knowledge',
    science:
      'Clay tokens and picture writing recorded transactions before full scripts. This game models durable records as a study bonus, not the origin of writing itself.',
  },
  {
    id: 'human.shared_measures',
    name: 'Shared Measures',
    knowledge: 28,
    effect: 'All new buildings cost 20% fewer materials',
    requires: ['human.tallying', 'human.baskets'],
    village: true,
    branch: 'Knowledge',
    science:
      'Agreed measures make quantities comparable. The universal material saving is a game model of coordination.',
  },
  {
    id: 'human.alphabet',
    name: 'The Alphabet',
    knowledge: 30,
    effect: 'Study workers ×1.25 Knowledge · phonetic literacy',
    requires: ['human.proto_writing'],
    village: true,
    branch: 'Knowledge',
    science:
      'An abjad gained vowel letters to mark spoken sound directly. The study bonus models literacy spreading faster than logographic writing; this is one simplified branch, not a universal sequence.',
  },
  {
    id: 'human.writing_materials',
    name: 'Writing Materials',
    knowledge: 38,
    effect: 'Study workers ×1.15 Knowledge · paper enlarges Knowledge storage',
    requires: ['human.alphabet'],
    village: true,
    branch: 'Knowledge',
    science:
      'Papyrus, parchment and paper each carried writing further than clay tablets. The storage and study gains model more recordable knowledge per site; these are design values, not measured capacities.',
  },
  {
    id: 'human.written_records',
    name: 'Written Records',
    knowledge: 48,
    effect: 'Archive capacity \u00d72 \u00b7 Study workers +50% Knowledge',
    requires: ['human.tallying', 'human.pottery'],
    village: true,
    branch: 'Knowledge',
    science:
      'Some early Mesopotamian tablets recorded economic transactions. Writing developed in multiple regions; this is one simplified branch.',
  },
  {
    id: 'human.apprenticeship',
    name: 'Apprenticeship',
    knowledge: 32,
    effect:
      'Observers \u00d72 Knowledge while at least one Study worker is supplied',
    requires: ['human.oral_tradition', 'human.hafted_tools'],
    village: true,
    branch: 'Knowledge',
    science:
      'Hands-on instruction links practical work and shared knowledge. This conditional bonus is a designed interaction.',
  },
  {
    id: 'human.brick_firing',
    name: 'Moulded Bricks',
    knowledge: 24,
    effect: 'Unlock Kilns · finish a brick batch to reveal Masonry',
    requires: ['human.controlled_firing', 'human.shared_measures'],
    village: true,
    branch: 'Construction',
    science:
      'Firing shaped clay makes a durable ceramic. This camp has local clay without a separate stock; Wood pays for fuel, not clay.',
  },
  {
    id: 'human.masonry',
    name: 'Masonry',
    knowledge: 36,
    effect: 'Unlock Brick Houses: six housing each',
    requires: ['human.brick_firing', 'human.timber_joinery'],
    village: true,
    branch: 'Construction',
    science:
      'Fitted masonry units can form walls. This branch uses fired bricks; many real communities also built with sun-dried mud brick.',
  },
  {
    id: 'human.storehouse_design',
    name: 'Storehouse Design',
    knowledge: 32,
    effect: 'Unlock Storehouses: material storage \u00d71.4 each',
    requires: ['human.brick_firing', 'human.baskets'],
    village: true,
    branch: 'Construction',
    science:
      'Containers and planned buildings support organised storage. The multiplied capacity is a game abstraction.',
  },
  {
    id: 'human.scribe_training',
    name: 'Scribe Training',
    knowledge: 40,
    effect: 'Unlock Libraries: more Study slots and Knowledge storage',
    requires: ['human.written_records', 'human.brick_firing'],
    village: true,
    branch: 'Construction',
    science:
      'Institutions preserved and taught specialised knowledge. Our brick cost is a construction choice, not a claim that writing depends on fired bricks.',
  },
  {
    id: 'human.insulated_kilns',
    name: 'Insulated Kilns',
    knowledge: 44,
    effect:
      'Future firing: 6 \u2192 4 Wood; 30 \u2192 24 worker-seconds per batch',
    requires: ['human.masonry', 'human.pottery'],
    village: true,
    branch: 'Construction',
    science:
      'Controlling heat loss and airflow changes fuel use and firing conditions. These fixed savings are balance values, not measured historical efficiencies.',
  },
  {
    id: 'human.bonded_brickwork',
    name: 'Bonded Brickwork',
    knowledge: 50,
    effect: 'All Brick Houses: 6 \u2192 8 housing',
    requires: ['human.masonry', 'human.shared_measures'],
    village: true,
    branch: 'Construction',
    science:
      'Arranging masonry units in overlapping courses helps walls act together. Housing bonuses simplify construction and structural design.',
  },
  {
    id: 'human.drying',
    name: 'Drying',
    knowledge: 8,
    effect: 'Unlock Drying Racks: a fuel-free reserve from spare hands and sun',
    village: true,
    branch: 'Preservation',
    science:
      'Sun, air and wind drying remove moisture to inhibit spoilage; it is the earliest curing method. This models the fuel-free baseline rather than any single site.',
  },
  {
    id: 'human.smoking',
    name: 'Smoking',
    knowledge: 14,
    effect:
      'Unlock Smokehouses: wood-fueled, staffed preservation that dries and protects with smoke',
    village: true,
    branch: 'Preservation',
    requires: ['human.drying'],
    science:
      'Slow hardwood smoke deposits antimicrobial phenols on top of drying, and smokehouses were secured outbuildings needing a steady fire \u2014 hence the fuel and a tender.',
  },
  {
    id: 'human.sealed_storage',
    name: 'Salt-curing',
    knowledge: 22,
    effect:
      'Unlock Cellars: large salt-cured reserves that hold surplus across seasons',
    village: true,
    branch: 'Preservation',
    requires: ['human.smoking'],
    science:
      'Salt draws moisture by osmosis, making food inhospitable to microbes; salted and stored food eased dependence on the seasonal harvest and funded long trade. No separate salt stock is modelled \u2014 curing stands in for the process.',
  },
  {
    id: 'human.fermentation',
    name: 'Fermentation',
    knowledge: 30,
    effect:
      'Preserve capacity \u00d71.5 and faster fill: preserves keep longer and cost less labour',
    village: true,
    branch: 'Preservation',
    requires: ['human.sealed_storage'],
    science:
      'Controlled microbes (lactic acid) preserve and aid digestibility among the oldest anthropogenic food uses; the sour taste trades immediate flavour for long shelf life. Unlocks only after the village has genuinely preserved.',
  },
  {
    id: 'human.fibre',
    name: 'Preparing Fibre',
    knowledge: 8,
    effect:
      'Unlock Fibre Sheds: a paid batch turns wood into fibre, tends on spare hands',
    village: true,
    branch: 'Fibre',
    science:
      'Wood is chipped and soaked to separate stiff fibres, the earliest step in any fibre craft. This models preparing raw material, not a single historical site.',
  },
  {
    id: 'human.weaving',
    name: 'Weaving',
    knowledge: 16,
    effect: 'Unlock Woven Cabins: six housing each for fibre',
    village: true,
    branch: 'Fibre',
    requires: ['human.fibre'],
    science:
      'Interlacing fibres over and under makes strong, flexible fabric. Woven walls and mats sheltered peoples long before masonry; housing values are abstractions, not measured yields.',
  },
  {
    id: 'human.treating',
    name: 'Fibre Treatments',
    knowledge: 28,
    effect:
      'Fibre capacity \u00d71.5 and faster fill: batches keep longer and cost less labour',
    village: true,
    branch: 'Fibre',
    requires: ['human.weaving'],
    science:
      'Coating and tightening fibres repels water and holds shape across seasons, so a shed keeps longer and fills with less effort. These capacity and speed gains are game models, not measured historical efficiencies.',
  },
  {
    id: 'human.coppicing',
    name: 'Coppicing',
    knowledge: 16,
    effect:
      'A managed stand yields a Wood windfall now, then regrows slowly — present wood versus future supply',
    requires: ['human.fibre'],
    village: true,
    branch: 'Woodlands',
    science:
      'Cutting a managed woodland stand to ground encourages it to sprout many straight shoots for firewood, fencing and poles, so the same plot feeds several generations instead of being logged once and left bare. The game models one such harvest: a present windfall traded against a regrowth pause in continuous Woodcutting, not a measured yield curve.',
  },
  {
    id: 'human.charcoal',
    name: 'Char Burning',
    knowledge: 20,
    effect:
      'Unlock Char Kilns: burn Wood into Charcoal, a denser ingredient for firing bricks — present wood versus a banked future material',
    requires: ['human.coppicing'],
    village: true,
    branch: 'Woodlands',
    science:
      'Smothering wood in an oxygen-poor kiln drives off gases and leaves carbon-rich charcoal, a denser, hotter-burning material that sticks around as a bankable ingredient rather than burning up at once. This game models the char kiln as one step in the Woodlands line: present wood traded for a stored firing ingredient, not a measured historical yield.',
  },
  {
    id: 'human.copper_smelting',
    name: 'Copper Smelting',
    knowledge: 14,
    effect: 'Unlock Metal Works: +1 slot · Stoneworkers +10%',
    requires: ['human.stoneworking'],
    village: true,
    branch: 'Metals',
    science:
      'Native copper was hammered cold until smelting freed it from ore with heat. The Metal Works is one such furnace; the +10% models refined tools, not every ancient copper-working site.',
  },
  {
    id: 'human.bronze_working',
    name: 'Bronze Working',
    knowledge: 20,
    effect: 'Stoneworkers +50%',
    requires: ['human.copper_smelting'],
    village: true,
    branch: 'Metals',
    science:
      'Alloying copper with tin makes a far harder metal than either on its own. The step models bronze tools enabling larger mines; exact recipes varied across regions and centuries.',
  },
  {
    id: 'human.lead_bronze',
    name: 'Leaded Bronze',
    knowledge: 26,
    effect: 'Stoneworkers +25%',
    requires: ['human.bronze_working'],
    village: true,
    branch: 'Metals',
    science:
      'Adding lead improved casting flow into finer, sharper tools. The gain models improved tool quality rather than a single invented alloy; leaded bronze coexisted with pure bronze.',
  },
  {
    id: 'human.iron_smelting',
    name: 'Iron Smelting',
    knowledge: 32,
    effect: 'Stoneworkers +50%',
    requires: ['human.lead_bronze'],
    village: true,
    branch: 'Metals',
    science:
      'The bloomery produced workable iron at higher heat than copper — a leap that reshaped economies. The step models iron tools opening deeper mines, not a universal historical sequence.',
  },
  {
    id: 'human.iron_tools',
    name: 'Iron Tools',
    knowledge: 38,
    effect: 'Woodcutters +20% · Farmers +10%',
    requires: ['human.iron_smelting'],
    village: true,
    branch: 'Metals',
    science:
      'Iron axes, saws and ploughtips spread into wood, stone and field work. The gains model widely adopted iron implements; early iron and still-present bronze tools coexisted for long.',
  },
  {
    id: 'human.carbon_control',
    name: 'Carbon Control',
    knowledge: 44,
    effect: 'Stoneworkers +20%',
    requires: ['human.iron_tools'],
    village: true,
    branch: 'Metals',
    science:
      'Learning to control carbon in iron produced steel. This models organized control of the carburizing process; the knowledge cost compresses a slow empirical tradition.',
  },
  {
    id: 'human.crucible_steel',
    name: 'Crucible Steel',
    knowledge: 52,
    effect: 'Woodcutters +25%',
    requires: ['human.carbon_control'],
    village: true,
    branch: 'Metals',
    science:
      'Crucible (wootz) steel melted iron with carbon in a vessel for consistent, hard steel. It is the pre-modern capstone here; later industrial steel is out of scope for this ladder.',
  },
  {
    id: 'human.steam_engine',
    name: 'Steam Engine',
    knowledge: 60,
    effect:
      'Unlock the Steam Engine: burn Wood to make Mechanical Power that boosts Woodcutting',
    requires: ['human.crucible_steel'],
    village: true,
    branch: 'Industrial',
    science:
      "Watt's rotative engine turned heat into factory power independent of rivers. " +
      'The engine models on-demand machine power, not a measured output.',
  },
  {
    id: 'human.power_plant',
    name: 'Power Plant',
    knowledge: 70,
    effect:
      'Unlock the Power Plant: burn Wood to generate Electrical Power that multiplies quarrying',
    requires: [
      'human.crucible_steel',
      'human.portland_cement',
      'human.copper_smelting',
    ],
    village: true,
    branch: 'Industrial',
    science:
      'A fuel-fired generator turned heat into a storable current that could drive machinery anywhere. ' +
      'The plant models power as a decision: run the fuel out and the multiplier collapses, so skill lives in fuel logistics, never removed.',
  },
  {
    id: 'human.silicon_purification',
    name: 'Silicon Purification',
    knowledge: 35,
    effect:
      'Purify silicon from sand via energy-intensive electrolysis — the feedstock for chips',
    requires: ['human.power_plant', 'human.portland_cement'],
    village: true,
    branch: 'Computing',
    science:
      'Semiconductor-grade silicon must be about 99.9999999% pure; growing it into single crystals is energy-hungry, so the feedstock only exists where power and refractories do.',
  },
  {
    id: 'human.transistor',
    name: 'Transistor',
    knowledge: 55,
    effect:
      'Unlock the Semiconductor Fab: compute on silicon to accelerate research',
    requires: ['human.silicon_purification'],
    village: true,
    branch: 'Computing',
    science:
      'Bardeen, Brattain and Shockley turned silicon into a switch; Noyce and Kilby put many on one chip. The chip models knowledge acceleration, not a measured output.',
  },
  {
    id: 'human.lime_burning',
    name: 'Lime Burning',
    knowledge: 14,
    effect: 'Unlock the Lime Kiln · burn Stone into Lime · opens Plasterwork',
    requires: ['human.masonry'],
    village: true,
    branch: 'Construction',
    science:
      'Heating limestone drives off carbon dioxide, turning rock into quicklime that slakes into a binder. Fire temperature and timing set the product; this is one simplification.',
  },
  {
    id: 'human.plasterwork',
    name: 'Plasterwork',
    knowledge: 20,
    effect:
      'lime-washed Granaries hold more Food and Archives hold more Knowledge',
    requires: ['human.lime_burning'],
    village: true,
    branch: 'Construction',
    science:
      'Slaked lime coated storage walls, sealing out moisture and vermin. The per-building bonus models that protective wash, not a universal improvement.',
  },
  {
    id: 'human.limecrete',
    name: 'Limecrete',
    knowledge: 26,
    effect: 'Brick Houses gain +2 housing when bonded with lime-concrete',
    requires: ['human.plasterwork'],
    village: true,
    branch: 'Construction',
    science:
      'Lime-rich mixes set harder and resist cracking, letting masonry act as a unit. Housing values are abstractions of that durability, not measured yields.',
  },
  {
    id: 'human.hydraulic_lime',
    name: 'Hydraulic Lime',
    knowledge: 18,
    effect:
      "Clay-rich lime sets even underwater — Smeaton's docks, standardized by Vicat. A cheap binder that lifts fibre stores.",
    requires: ['human.lime_burning'],
    village: true,
    branch: 'Cement',
    science:
      'Clay in the lime burns into a binder that hardens under water, so it works where water gets in. This documents the Smeaton–Vicat advance; the game models the milestone, not a measured yield.',
  },
  {
    id: 'human.portland_cement',
    name: 'Portland Cement',
    knowledge: 26,
    effect:
      'Burned lime and clay to clinker, then ground it — cement that sets like rock. Unlocks the Cement Kiln and Concrete Mixer and jumps concrete stores.',
    requires: ['human.insulated_kilns'],
    village: true,
    branch: 'Cement',
    science:
      'Aspdin burned lime and clay to a clinker and ground it into a cement that sets like rock. Cement needs a hotter kiln than brick or lime — hence the Insulated Kilns lock. Documented history; the game models the milestone, not a measured yield.',
  },
  {
    id: 'human.reinforced_concrete',
    name: 'Reinforced Concrete',
    knowledge: 40,
    effect:
      "Concrete takes compression; iron rebar takes tension. Hennebique's reinforced concrete made beams, tanks and silos. Opens the Rebar and Structure Yard.",
    requires: ['human.iron_tools'],
    village: true,
    branch: 'Cement',
    science:
      "Embedded iron carries concrete's tension; Hennebique's reinforced concrete made long-span beams, tanks and silos. A documented advance; the game models the capability, not a measured yield.",
  },
  {
    id: 'human.prestress_concrete',
    name: 'Prestressed Concrete',
    knowledge: 48,
    effect:
      'Pre-stress the rebar before the load arrives, so spans go farther and parts ship ready. Reinforces every concrete store.',
    requires: ['human.reinforced_concrete'],
    village: true,
    branch: 'Cement',
    science:
      'Pre-stressing the steel before loading lets concrete carry larger spans and lets parts ship ready-cast. A twentieth-century advance. Documented history; the game models the capability, not a measured yield.',
  },
  {
    id: 'human.mortar',
    name: 'Mortar',
    knowledge: 34,
    effect:
      'Unlock Stone Stores and Rubble Houses — capacity from local Stone and Wood, fewer Bricks',
    requires: ['human.masonry', 'human.shared_measures'],
    village: true,
    branch: 'Construction',
    science:
      'Mixing lime or cement with sand makes a binder that sets hard, letting rubble and ashlar carry load without precisely dressed stone. This models the mortar that unites masonry, not one hydraulic recipe.',
  },
  {
    id: 'human.arches',
    name: 'Structural Arches',
    knowledge: 44,
    effect: 'Stone Stores +50% capacity · Rubble Houses +2 housing',
    requires: ['human.mortar'],
    village: true,
    branch: 'Construction',
    science:
      'An arch routes load along a curve to its supports, spanning openings a stone lintel cannot. This models the capacity and housing gains from that shaping; exact stone volumes vary by period and region.',
  },
  {
    id: 'human.timber_trusses',
    name: 'Timber Trusses',
    knowledge: 48,
    effect: 'Timber trusses widen column-free halls · Brick Houses +1 housing',
    requires: ['human.arches'],
    village: true,
    branch: 'Construction',
    science:
      'A truss ties and braces timbers into a rigid frame that carries a roof across a column-free span, letting walls rise higher than a plain beam. The housing gain models the denser, taller hall that frame encloses; span and timber size vary by region and availability.',
  },
  {
    id: 'human.vault',
    name: 'Barrel Vaults',
    knowledge: 52,
    effect:
      'Stone barrel vaults fireproof and raise walls · Brick Houses +1 housing',
    requires: ['human.timber_trusses'],
    village: true,
    branch: 'Construction',
    science:
      'A barrel vault turns an arch into a roof of stone, spanning a hall without wood to burn and taller than a stone lintel. The housing gain models that shier, higher masonry volume; vault heights and spans depend on local practice and material.',
  },
  {
    id: 'human.dome',
    name: 'Domes',
    knowledge: 56,
    effect: 'Domes crown a column-free central room · Brick Houses +1 housing',
    requires: ['human.vault'],
    village: true,
    branch: 'Construction',
    science:
      'A dome is an arch turned all the way round, covering a round or central room with no inner supports. The housing gain models the denser, taller space its shell encloses; dome sizes range from small cupolas to great central roofs.',
  },
  {
    id: 'human.flying_buttress',
    name: 'Flying Buttresses',
    knowledge: 60,
    effect:
      'External arches throw roof thrust out to piers · Brick Houses +1 housing, Libraries +100 Knowledge',
    requires: ['human.dome'],
    village: true,
    branch: 'Construction',
    science:
      'A flying buttress carries a roof-thrust over an aisle to a separate pier, so a wall need no longer brace itself and can rise tall and open. The housing and library-storage gains model that taller, lighter, brighter volume; the exact thrusts depend on the building and its roof.',
  },
  {
    id: 'human.ribbed_vault',
    name: 'Ribbed Vaults',
    knowledge: 64,
    effect:
      'Diagonal ribs route loads to piers · Brick Houses +2 housing, Libraries +150 Knowledge',
    requires: ['human.flying_buttress'],
    village: true,
    branch: 'Construction',
    science:
      'A ribbed vault routes its loads along diagonal ribs down to a few piers, letting the infill be light and the walls tallest of all. The housing and library-storage gains model that concentrated, soaring structure; rib geometries vary widely by region and period.',
  },
  {
    id: 'human.terracing',
    name: 'Terracing',
    knowledge: 52,
    effect: 'Farmers +20% Food · slopes turned to arable land',
    requires: ['human.iron_tools', 'human.heavy_plough'],
    village: true,
    branch: 'Food',
    science:
      'Hillside steps cut erosion and hold moisture, turning steep, otherwise unusable slopes into fields. The gain models the extra arable area terraced slopes yield; stone-facing and their retaining labour vary region to region.',
  },
  {
    id: 'human.chinampas',
    name: 'Floating Gardens',
    knowledge: 57,
    effect: 'Farmers +25% Food · canals feed floating garden beds',
    requires: ['human.terracing', 'human.alphabet'],
    village: true,
    branch: 'Food',
    science:
      'Raised beds woven from plant fibres and mudded with canal silt float on shallow lakes, giving continuously irrigated, intensely fertile ground. The gain models the sustained high yields chinampas produce; their layout follows local water and crop.',
  },
  {
    id: 'human.dougong_bracketing',
    name: 'Dougong Bracketing',
    knowledge: 54,
    effect:
      '+4 housing · interlocking brackets span wide halls without columns',
    requires: ['human.writing_materials', 'human.timber_trusses'],
    village: true,
    branch: 'Construction',
    science:
      'Interlocking wooden brackets carry deep eaves across a column-free plan, letting great halls rise from joinery rather than load-bearing walls. The housing gain models the wider, taller enclosed volume a bracket frame enables; bracket sets differ by building status and region.',
  },
  {
    id: 'human.pillared_halls',
    name: 'Pillared Halls',
    knowledge: 59,
    effect: '+6 housing · columns carry a broad roof, freeing the plan',
    requires: ['human.dougong_bracketing'],
    village: true,
    branch: 'Construction',
    science:
      'A row of columns under a broad roof encloses a large, clear interior without massive walls, a layout many building cultures made routine. The housing gain models the extra enclosed floor area a pillared hall provides; span and height depend on the timber.',
  },
  {
    id: 'human.stone_stelae',
    name: 'Stelae',
    knowledge: 54,
    effect: '+100 Knowledge · carved stelae fix the calendar and the counts',
    requires: ['human.alphabet'],
    village: true,
    branch: 'Knowledge',
    science:
      'Tall carved stones record the calendar, the counts and the deeds of a place, giving a community a durable public memory across generations. The knowledge gain models the extra record-keeping a stele tradition supports; carving depth and content vary by culture.',
  },
  {
    id: 'human.codex',
    name: 'Codices',
    knowledge: 60,
    effect: '+150 Knowledge · folded book-pages gather many records at once',
    requires: ['human.stone_stelae', 'human.writing_materials'],
    village: true,
    branch: 'Knowledge',
    science:
      'Folded bark or hide pages hold far more than a single stone, letting many records, accounts and images be kept together and carried. The knowledge gain models the extra storage a codex tradition adds; the number of leaves and their annotation differ by tradition.',
  },
  {
    id: 'human.curing',
    name: 'Salt-Curing',
    knowledge: 36,
    effect: 'Salt-cured meat and fish lean-season stores — Preserved Food +60',
    requires: ['human.fermentation'],
    village: true,
    branch: 'Preservation',
    science:
      'Drawing moisture out with salt lets meat and fish keep for months without refrigeration, the great archaic way to bank protein for the lean season. The gain models that extra preserved buffer layered on top of drying, smoking and sealed pots; salting rigor varies by product and climate.',
  },
  {
    id: 'human.tailoring',
    name: 'Tailoring',
    knowledge: 34,
    effect: 'Cut-and-sewn cloth wastes less — Fibre capacity +40',
    requires: ['human.treating'],
    village: true,
    branch: 'Fibre',
    science:
      'Cutting cloth to a body shape and sewing the pieces fits more garment from less weave and keeps it in shape through use, so each unit of fibre lasts and trades further than flat undressed cloth. The gain models that material efficiency over the woven total; seam patterns and fastenings differ by culture.',
  },

  {
    id: 'human.ore_dressing',
    name: 'Ore Dressing',
    knowledge: 24,
    requires: ['human.iron_smelting', 'human.charcoal'],
    village: true,
    branch: 'Manufacturing',
    effect: 'Smelt Iron at Metal Works with Stone and Charcoal',
    science:
      'Sorting ore concentrates the useful mineral before smelting. Stone represents ore-bearing rock here. Ordinary stone does not turn into iron.',
  },
  {
    id: 'human.sawmilling',
    name: 'Frame Saws',
    knowledge: 30,
    requires: ['human.ore_dressing', 'human.iron_tools'],
    village: true,
    branch: 'Manufacturing',
    effect:
      'Unlock Sawmills and Row Houses · spend stored Mechanical Power to saw faster',
    science:
      'A frame holds the blade under tension. A powered mechanism can drive the same repeated cutting motion. The iron prerequisite represents this settlement’s tools.',
  },
  {
    id: 'human.pack_trains',
    name: 'Pack Trains',
    knowledge: 14,
    requires: ['human.sawmilling'],
    village: true,
    branch: 'Trade',
    effect: 'Unlock Trading Posts · trade for Iron or Charcoal',
    science:
      'Dividing cargo among pack animals lets a caravan carry more in one trip. The fixed journey time and exchange rate are game rules.',
  },
  {
    id: 'human.market_days',
    name: 'Market Days',
    knowledge: 16,
    requires: ['human.pack_trains'],
    village: true,
    branch: 'Trade',
    effect:
      'Build Markets for merchant discounts · deliver to two partners to reveal River Navigation',
    science:
      'Recurring markets bring buyers and sellers together. The game represents repeat dealing with better terms for both small and bulk orders.',
  },
  {
    id: 'human.river_navigation',
    name: 'River Navigation',
    knowledge: 22,
    requires: ['human.market_days'],
    village: true,
    branch: 'Trade',
    effect: 'Build River Docks for parallel bulk shipments · requires a Market',
    science:
      'Buoyancy supports heavy cargo. Loading and unloading take time, represented here by longer trips along a shared river.',
  },
  {
    id: 'human.cartwrights',
    name: 'Cartwrights',
    knowledge: 10,
    requires: ['human.pack_trains'],
    village: true,
    branch: 'Trade',
    effect:
      'Build Freight Carts · carry two extra loads and reach Forge Valley with Steel Refining',
    science:
      'Wheels support the weight of a load while a team pulls it along. Carts need a passable surface.',
  },
  {
    id: 'human.roadbuilding',
    name: 'Road Building',
    knowledge: 12,
    requires: ['human.cartwrights'],
    village: true,
    branch: 'Trade',
    effect: 'Build Stone Roads · speed up every trade route',
    science:
      'A firm surface keeps wheels from sinking into soft ground. Each road here improves part of a shared network.',
  },
  {
    id: 'human.steelmaking',
    name: 'Steel Refining',
    knowledge: 36,
    requires: ['human.ore_dressing', 'human.crucible_steel'],
    village: true,
    branch: 'Manufacturing',
    effect: 'Build Steelworks to refine Iron with Charcoal',
    science:
      'Steelmaking controls carbon and other impurities. Charcoal stands in for both fuel and a carbon source. The batch ratio is a game abstraction.',
  },
  {
    id: 'human.machine_tools',
    name: 'Machine Tools',
    knowledge: 44,
    requires: ['human.steelmaking', 'human.sawmilling'],
    village: true,
    branch: 'Manufacturing',
    effect:
      'Build Machine Shops · finish Machine Parts to reveal Precision Gauges',
    science:
      'Guided cutting tools help reproduce a shape. A powered drive speeds the operation, while precision also depends on setup and measurement.',
  },
  {
    id: 'human.precision_gauges',
    name: 'Precision Gauges',
    knowledge: 48,
    requires: ['human.machine_tools'],
    village: true,
    branch: 'Manufacturing',
    effect: 'Spend Machine Parts on Tool Factories or Instrument Works',
    science:
      'A gauge checks a dimension against an agreed limit so separately made components can fit. The first batch represents practical experience, not a universal invention date.',
  },
  {
    id: 'human.production_planning',
    name: 'Production Planning',
    knowledge: 42,
    requires: ['human.precision_gauges'],
    village: true,
    branch: 'Manufacturing',
    effect:
      'Set automatic stock targets in Manufacturing · protect inputs for building',
    science:
      'A reorder point tells a workshop when to replenish stock. Here the workshop checks inventory whenever it is idle and uses spare labour.',
  },
  {
    id: 'human.papermaking',
    name: 'Papermaking',
    knowledge: 36,
    requires: [
      'human.oral_tradition',
      'human.writing_materials',
      'human.scribe_training',
    ],
    institution: 'human.library',
    village: true,
    branch: 'Education',
    effect: 'Paper Mills and Schools \u00b7 make Paper from Wood',
    science:
      'Wet fibres form a sheet as they dry. Wood represents the local fibre supply. Many earlier papers used other plant fibres or rags.',
  },
  {
    id: 'human.printing',
    name: 'Printing',
    knowledge: 44,
    requires: ['human.papermaking'],
    institution: 'human.school',
    village: true,
    branch: 'Education',
    effect:
      'Printing Press \u00b7 each School paired with a Library adds 10% Study output',
    science:
      'A reusable printing surface can produce many copies. The game groups different printing methods in one workshop.',
  },
  {
    id: 'human.higher_learning',
    name: 'Higher Learning',
    knowledge: 60,
    requires: ['human.printing'],
    institution: 'human.printing_press',
    village: true,
    branch: 'Education',
    effect: 'Universities \u00b7 spend Books to open five fields of study',
    science:
      'Teachers and students can share texts and compare explanations. A printed curriculum is a choice for this settlement.',
  },
  {
    id: 'human.mathematics',
    name: 'Mathematics',
    knowledge: 64,
    requires: ['human.higher_learning'],
    institution: 'human.university',
    village: true,
    branch: 'Education',
    effect: 'Double the School and Library pairing bonus to 20%',
    science:
      'Shared notation lets students check each step of a calculation. Mathematics also existed long before universities.',
  },
  {
    id: 'human.medicine',
    name: 'Medicine',
    knowledge: 52,
    requires: ['human.higher_learning'],
    institution: 'human.university',
    village: true,
    branch: 'Education',
    effect:
      'Teaching Clinics \u00b7 food storage and more time to recover from shortages',
    science:
      'Training caregivers spreads practical knowledge. Slower decline represents relief work and care, which cannot replace food.',
  },
  {
    id: 'human.organisation',
    name: 'Organisation',
    knowledge: 58,
    requires: ['human.higher_learning'],
    institution: 'human.university',
    village: true,
    branch: 'Education',
    effect: 'Each University paired with a Market adds one caravan load',
    science:
      'Common ledgers help coordinate deliveries among merchants. Extra carrying capacity represents fewer empty places.',
  },
  {
    id: 'human.natural_science',
    name: 'Natural Science',
    knowledge: 64,
    requires: ['human.higher_learning'],
    institution: 'human.university',
    village: true,
    branch: 'Education',
    effect:
      'Farmers +15% Food while a Study worker compares crops \u00b7 opens Peer Review',
    science:
      'Comparing plots helps distinguish useful changes from variation in growing conditions. The yield bonus is illustrative.',
  },
  {
    id: 'human.engineering',
    name: 'Engineering',
    knowledge: 72,
    requires: ['human.higher_learning'],
    institution: 'human.university',
    village: true,
    branch: 'Education',
    effect:
      '+15% Stone per Stoneworker \u00b7 make Instruments at Instrument Works after Precision Gauges',
    science:
      'Standard tools help engineers repeat measurements and plan how to move heavy loads. Instruments stand for many kinds of apparatus.',
  },
  {
    id: 'human.peer_review',
    name: 'Peer Review',
    knowledge: 80,
    requires: ['human.natural_science'],
    institution: 'human.university',
    village: true,
    branch: 'Education',
    effect:
      'Scientific Societies \u00b7 connect them to Universities for a Study bonus',
    science:
      'Sharing methods lets other investigators question and repeat a result. Publication does not guarantee correctness.',
  },
  {
    id: 'human.experimentation',
    name: 'Experimental Methods',
    knowledge: 92,
    requires: [
      'human.engineering',
      'human.peer_review',
      'human.precision_gauges',
    ],
    institution: 'human.society',
    village: true,
    branch: 'Education',
    effect:
      'Laboratories for research and Calibration Benches for manufacturing',
    science:
      'Repeated measurements and controlled comparisons help separate a proposed effect from unrelated changes.',
  },
  {
    id: 'human.modelling',
    name: 'Computational Modelling',
    knowledge: 120,
    requires: [
      'human.experimentation',
      'human.mathematics',
      'human.transistor',
    ],
    institution: 'human.laboratory',
    village: true,
    branch: 'Education',
    effect: 'Running Fabs triple the lab bonus for paired staffed Laboratories',
    science:
      'Models use calculations to explore predictions. Comparing predictions with observations helps expose mistakes.',
  },

  {
    id: 'human.reserve_planning',
    name: 'Reserve Planning',
    knowledge: 14,
    village: true,
    branch: 'Experience',
    requires: [],
    effect: '+30 Food storage · +10 Preserved capacity per Drying Rack',
    science:
      'Keeping part of a harvest in reserve helps bridge gaps between harvests. Extra capacity still needs filling.',
  },
  {
    id: 'human.specialisation',
    name: 'Specialisation',
    knowledge: 12,
    village: true,
    branch: 'Experience',
    requires: [],
    effect:
      'Assign 3 or more Woodcutters or Stoneworkers to boost that group by 15%',
    science:
      'Teams can divide a task into steps. The team size is a game rule.',
  },
  {
    id: 'human.rotational_forestry',
    name: 'Rotational Forestry',
    knowledge: 24,
    village: true,
    branch: 'Experience',
    requires: [],
    effect:
      'Woodcutters retain 75% output during regrowth · +20 Wood capacity per Wood Camp',
    science:
      'Cutting different stands at different times leaves some timber available while other plots regrow.',
  },
  {
    id: 'human.grid_storage',
    name: 'Grid Storage',
    knowledge: 40,
    village: true,
    branch: 'Experience',
    requires: [],
    effect:
      'Double Electrical Power storage from 100 to 200 · bank extra supply for Fabs',
    science:
      'Stored energy can bridge a gap in generation. This simplified buffer ignores conversion losses.',
  },
];
