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
  | 'food'
  | 'wood'
  | 'stone'
  | 'knowledge'
  | 'bricks'
  | 'fibre'
  | 'yarn'
  | 'cloth';
export type CampJob =
  | 'foraging'
  | 'woodcutting'
  | 'stoneworking'
  | 'farming'
  | 'observing'
  | 'studying'
  | 'spinning'
  | 'weaving';
export const campJobs: { id: CampJob; name: string }[] = [
  { id: 'foraging', name: 'Foragers' },
  { id: 'woodcutting', name: 'Woodcutters' },
  { id: 'stoneworking', name: 'Stoneworkers' },
  { id: 'farming', name: 'Farmers' },
  { id: 'observing', name: 'Observer' },
  { id: 'studying', name: 'Study' },
  { id: 'spinning', name: 'Spinners' },
  { id: 'weaving', name: 'Weavers' },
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
  | 'human.spinning_hut'
  | 'human.loom'
  | 'human.field_shelter'
  | 'human.pack_workshop';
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
  | 'human.fibre_processing'
  | 'human.hand_spinning'
  | 'human.loom_weaving'
  | 'human.spindle_whorls'
  | 'human.loom_weights'
  | 'human.tailoring'
  | 'human.pack_making';
export interface CampBuilding {
  id: CampBuildingId;
  name: string;
  wood: number;
  stone?: number;
  bricks?: number;
  cloth?: number;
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
    id: 'human.spinning_hut',
    name: 'Spinning Hut',
    wood: 16,
    stone: 4,
    discovery: 'human.hand_spinning',
    effect: '+1 Spinner slot · turn Fibre into Yarn in paid batches',
  },
  {
    id: 'human.loom',
    name: 'Loom',
    wood: 18,
    stone: 4,
    discovery: 'human.loom_weaving',
    effect: '+1 Weaver slot · turn Yarn into Cloth in paid batches',
  },
  {
    id: 'human.field_shelter',
    name: 'Field Shelter',
    wood: 4,
    cloth: 6,
    discovery: 'human.tailoring',
    effect: '+4 housing',
  },
  {
    id: 'human.pack_workshop',
    name: 'Pack Workshop',
    wood: 12,
    cloth: 8,
    discovery: 'human.pack_making',
    effect: '+5% Woodcutter and Stoneworker output per workshop',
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
    id: 'human.fibre_processing',
    name: 'Fibre Processing',
    knowledge: 16,
    effect: 'Fed Foragers also gather 0.10 Fibre/s each',
    requires: ['human.cordage', 'human.baskets'],
    village: true,
    branch: 'Textiles',
    science:
      'Useful plant fibres must be separated and prepared. This camp has local wild fibre plants; their fixed yield is a game abstraction.',
  },
  {
    id: 'human.hand_spinning',
    name: 'Hand Spinning',
    knowledge: 24,
    effect: 'Unlock Spinning Huts and Spinners: 8 Fibre \u2192 4 Yarn',
    requires: ['human.fibre_processing'],
    village: true,
    branch: 'Textiles',
    science:
      'Twisting prepared fibres makes yarn. Historical methods included splicing and twisting; this is not one universal sequence.',
  },
  {
    id: 'human.loom_weaving',
    name: 'Loom Weaving',
    knowledge: 28,
    effect: 'Unlock Looms and Weavers: 4 Yarn \u2192 4 Cloth',
    requires: ['human.hand_spinning'],
    village: true,
    branch: 'Textiles',
    science:
      'Weaving interlaces warp and weft. A loom holds threads in position; tools and methods varied between societies.',
  },
  {
    id: 'human.spindle_whorls',
    name: 'Spindle Whorls',
    knowledge: 32,
    effect: 'Future spinning work: 30 \u2192 20 worker-seconds per batch',
    requires: ['human.hand_spinning', 'human.clay_preparation'],
    village: true,
    branch: 'Textiles',
    science:
      'A weighted spindle maintains rotational momentum and helps form even yarn. Our time saving is a balance value.',
  },
  {
    id: 'human.loom_weights',
    name: 'Loom Weights',
    knowledge: 36,
    effect: 'Future weaving work: 40 \u2192 30 worker-seconds per batch',
    requires: ['human.loom_weaving', 'human.pottery'],
    village: true,
    branch: 'Textiles',
    science:
      'Weights keep warp threads under tension on a warp-weighted loom. Weights could be clay or stone; Pottery is a game dependency. This represents one loom tradition.',
  },
  {
    id: 'human.tailoring',
    name: 'Tailoring',
    knowledge: 32,
    effect: 'Unlock Field Shelters: Cloth-funded housing',
    requires: ['human.loom_weaving'],
    village: true,
    branch: 'Textiles',
    science:
      'Cutting and joining cloth allows fitted coverings. The housing choice and fixed capacity are game simplifications.',
  },
  {
    id: 'human.pack_making',
    name: 'Pack Making',
    knowledge: 32,
    effect: 'Unlock Pack Workshops: cloth improves material hauling',
    requires: ['human.loom_weaving'],
    village: true,
    branch: 'Textiles',
    science:
      'Carrying equipment helps move gathered goods. Our workshop bonus abstracts hauling within worker output; there are no separate routes yet.',
  },
];
