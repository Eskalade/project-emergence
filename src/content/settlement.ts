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
export type CampResource =
  'food' | 'wood' | 'stone' | 'knowledge' | 'bricks' | 'preserved' | 'metal';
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
  | 'human.library'
  | 'human.drying_rack'
  | 'human.smokehouse'
  | 'human.cellar'
  | 'human.smelting_furnace';
export type DiscoveryId =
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
  | 'human.irrigation'
  | 'human.timber_joinery'
  | 'human.tallying'
  | 'human.shared_measures'
  | 'human.written_records'
  | 'human.apprenticeship'
  | 'human.brick_firing'
  | 'human.masonry'
  | 'human.storehouse_design'
  | 'human.scribe_training'
  | 'human.insulated_kilns'
  | 'human.bonded_brickwork'
  | 'human.drying'
  | 'human.smoking'
  | 'human.sealed_storage'
  | 'human.fermentation'
  | 'human.prospecting'
  | 'human.smelting'
  | 'human.copper_working'
  | 'human.bronze_working';
export interface CampBuilding {
  id: CampBuildingId;
  name: string;
  wood: number;
  stone?: number;
  bricks?: number;
  effect: string;
  maxCount?: number;
  costGrowth?: number;
  discovery?: DiscoveryId;
}
export const campBuildings: CampBuilding[] = [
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
    effect: 'Establish a village: 8 people, food work and a food surplus',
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
    id: 'human.library',
    name: 'Library',
    wood: 16,
    bricks: 12,
    discovery: 'human.scribe_training',
    effect: '+2 Study slots · +75 Knowledge storage',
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
    id: 'human.smelting_furnace',
    name: 'Smelting Furnace',
    wood: 20,
    stone: 16,
    discovery: 'human.smelting',
    effect: 'One smelting place · assigned Study workers tend paid smelting',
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
  science?: string;
  input?: Partial<Record<CampResource, number>>;
}
export const discoveries: CampDiscovery[] = [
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
    id: 'human.prospecting',
    name: 'Prospecting',
    knowledge: 10,
    effect: 'Read the quarries for workable ore; unlocks Smelting',
    village: true,
    branch: 'Metals',
    requires: ['human.stoneworking'],
    science:
      'Early miners recognised ore by colour, streak and accompanying minerals across the Fertile Crescent and Anatolia. Recognising workable stone, rather than inventing mining, is what this discovery models.',
  },
  {
    id: 'human.smelting',
    name: 'Smelting',
    knowledge: 18,
    effect:
      'Unlock Smelting Furnaces: pay Wood fuel and consume Stone to smelt Metal',
    village: true,
    branch: 'Metals',
    requires: ['human.prospecting', 'human.controlled_firing'],
    science:
      'Drawing metal from ore needs sustained heat and a reducing fuel, which is why the furnace is tied to controlled firing and pays Wood for charcoal-like heat. The Stone consumed stands in for crushed ore; no separate ore stock is modelled here.',
  },
  {
    id: 'human.copper_working',
    name: 'Copper Working',
    knowledge: 14,
    effect: 'Copper axes and picks: Woodcutters +50%, Stoneworkers +50%',
    village: true,
    branch: 'Metals',
    requires: ['human.smelting'],
    input: { metal: 10 },
    science:
      'Pure copper is soft, so early artisans worked it cold and by annealing into axes and picks that softened wood and soft stone. The metal spent here buys the first tools; better alloys are a later step.',
  },
  {
    id: 'human.bronze_working',
    name: 'Bronze Working',
    knowledge: 20,
    effect:
      'Bronze axes, picks and plough-tips: Woodcutters +75%, Stoneworkers +75%, Farmers +25%',
    village: true,
    branch: 'Metals',
    requires: ['human.copper_working'],
    input: { metal: 20 },
    science:
      'Bronze is copper alloyed with tin (or arsenic); the alloy is harder and, crucially, can be melted and cast in a kiln, so tools, picks and plough-tips could be made in quantity. Tin ore is itself read from the quarries, which is why bronze follows copper and smelting. These boosted wood, soft-stone and agricultural work across the village.',
  },
];
