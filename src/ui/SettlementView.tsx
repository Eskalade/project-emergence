import { mandate } from '../engine/campaign';
import { takeOver } from '../engine/delegation';
import { Council } from './Council';
import { EconomicMemory } from './EconomicMemory';
import { PublicWorks } from './PublicWorks';
import { activeOrders, laneJob, lane } from '../engine/lines';
import { useSettlementPins } from './useSettlementPins';
import { circuits, connected } from '../engine/grid';
import { stockPlan } from '../engine/settlement';
import { ObjectivePanel } from './ObjectivePanel';
import { FlightControl } from './FlightControl';
import { GridPanel } from './GridPanel';
import { ForestryOffice } from './ForestryOffice';
import { Chronicle } from './Chronicle';
import { TradePanel } from './TradePanel';
import {
  ManufacturingPanel,
  materialName,
  isProduct,
} from './ManufacturingPanel';
import { products, recipes, type Product } from '../content/manufacturing';
import {
  education,
  manufacturingCrew,
  productAvailable,
} from '../engine/settlement';
import { districts, stockGroups, type View } from './settlementLayout';
import { SettlementTabs } from './SettlementTabs';
import { FloatingInspector } from './FloatingInspector';
import { campEvents } from '../content/campEvents';
import {
  eventChoicePreview,
  eventGainText,
  resolveCampEvent,
} from '../engine/campEvents';
import { Tutorial, type GuideStep } from './Tutorial';
import { useEffect, useState } from 'react';
import type { HumanCamp } from '../engine/campaign';
import {
  CAMP,
  campBuildings,
  campJobs,
  discoveries,
  type CampBuildingId,
  type CampJob,
  type DiscoveryId,
  type CampResource,
} from '../content/settlement';
import {
  assignWorker,
  arrivalStatus,
  buildCamp,
  canBuildCamp,
  campBuildingAvailable,
  campBuildingCost,
  campHousing,
  campRates,
  campSupply,
  workshopSpeed,
  campProductivity,
  campStock,
  kilnCrew,
  charKilnCrew,
  firingPreview,
  startFiring,
  preservingPreview,
  startPreserve,
  fibrePreview,
  startFibre,
  charcoalPreview,
  startCharcoal,
  limePreview,
  concretePreview,
  mixConcrete,
  startLime,
  coppicePreview,
  startCoppice,
  regrowing,
  studyWorkers,
  freeWorkers,
  workerSlots,
  campCapacity,
  canDiscover,
  discoverCamp,
  staffed,
  discoveryAvailable,
} from '../engine/settlement';
import { StructureButton } from './StructureButton';
const n = (value: number) => Number(value.toFixed(2)).toString();
const rate = (value: number) => `${value > 0 ? '+' : ''}${n(value)}/s`;
type Selection =
  | { kind: 'building'; id: CampBuildingId }
  | { kind: 'discovery'; id: DiscoveryId };
export function SettlementView({
  camp,
  update,
  returnOrigins,
}: {
  camp: HumanCamp;
  update: (change: (camp: HumanCamp) => HumanCamp) => void;
  returnOrigins: () => void;
}) {
  const { pins, toggle } = useSettlementPins();
  const [area, setArea] = useState('');
  const [district, setDistrict] = useState('');
  const [view, setView] = useState<View>('City');
  const [compactLog, setCompactLog] = useState(false);
  const [folded, setFolded] = useState<string[]>(() =>
    matchMedia('(max-width: 700px)').matches
      ? ['Materials', 'Energy', 'Reserves', 'Manufactured']
      : [],
  );
  useEffect(() => {
    const narrow = matchMedia('(max-width: 700px)');
    const resize = () =>
      setFolded(
        narrow.matches
          ? ['Materials', 'Energy', 'Reserves', 'Manufactured']
          : [],
      );
    narrow.addEventListener('change', resize);
    return () => narrow.removeEventListener('change', resize);
  }, []);
  const [chosen, setChosen] = useState<Product>('iron');
  const [query, setQuery] = useState('');
  const match = (item: { name: string }) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase());
  const [batches, setBatches] = useState<1 | 5 | 25>(1);
  const [firingFuel, setFiringFuel] = useState<'wood' | 'charcoal'>('wood');
  const preview = firingPreview(camp, batches, firingFuel);
  const [preserveBatches, setPreserveBatches] = useState<1 | 5 | 25>(1);
  const preserve = preservingPreview(camp, preserveBatches);
  const [fibreBatches, setFibreBatches] = useState<1 | 5 | 25>(1);
  const fibre = fibrePreview(camp, fibreBatches);
  const [coppiceBatches, setCoppiceBatches] = useState<0.5 | 1 | 5 | 25>(1);
  const coppice = coppicePreview(camp, coppiceBatches);
  const [charcoalBatches, setCharcoalBatches] = useState<1 | 5 | 25>(1);
  const charcoal = charcoalPreview(camp, charcoalBatches);
  const charcoalRelevant =
    camp.discoveries['human.charcoal'] ||
    campStock(camp, 'charcoal') > 0 ||
    !!camp.charcoal;
  const [limeBatches, setLimeBatches] = useState<1 | 5 | 25>(1);
  const concrete = concretePreview(camp);
  const lime = limePreview(camp, limeBatches);
  const [selected, setSelected] = useState<Selection | null>(null),
    [pinned, setPinned] = useState(false),
    [anchor, setAnchor] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // A completed purchase can disable the focused button and return focus to
    // the document. Escape must still close this mounted chapter's inspector.
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelected(null);
        setPinned(false);
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  const rates = campRates(camp),
    supply = campSupply(camp),
    arrival = arrivalStatus(camp),
    free = freeWorkers(camp),
    caps = campCapacity(camp);
  // Steam Power: how many engines exist and whether they are burning fuel. An
  // engine stalls (produces nothing) while Wood is out — the skill is fuel, not
  // the click. `supply.mechanicalPower` is the current generation rate, 0 when stalled.
  const steamEngines = camp.buildings['human.steam_engine'] ?? 0,
    steamFueled = steamEngines > 0 && camp.resources.wood > 0;
  // Electricity: how many Power Plants exist and whether they are burning fuel.
  // A plant stalls (generates no Electrical Power) while Wood is out; its
  // multiplier multiplies quarrying, so a village keeps its Wood line fed to
  // power it. `supply.electricalPower` is the current generation rate, 0 stalled.
  const powerPlants = camp.buildings['human.power_plant'] ?? 0,
    powerFueled = powerPlants > 0 && camp.resources.wood > 0;
  // Computing: how many Semiconductor Fabs exist and whether they run on
  // Electrical Power. A fab stalls (produces nothing, multiplier 1) while the
  // grid is drained; the multiplier multiplies research, so a village keeps its
  // power plants running. `supply.computingPower` is the current generation rate,
  // 0 stalled.
  const fabs = camp.buildings['human.semiconductor_fab'] ?? 0,
    fabFueled = fabs > 0 && (camp.resources.electricalPower ?? 0) > 0;
  const resourceStatus = (id: CampResource) => {
    if (!caps[id]) return 'No storage';
    if (id === 'briquettes' && supply.grid.burn > 0)
      return rate(-supply.grid.burn);
    if (isProduct(id)) {
      if (caps[id] > 0 && campStock(camp, id) >= caps[id]) return 'Full';
      const job = laneJob(camp, id);
      if (job?.product !== id) return 'Made in Industry';
      return !job.workLeft
        ? 'Ready'
        : manufacturingCrew(camp, job) && supply.fulfillment
          ? 'Making'
          : 'Paused';
    }
    if (id === 'preserved') {
      if (campStock(camp, 'preserved') >= caps.preserved) return 'Full';
      if (!camp.preserving) return '';
      return camp.preserving.workLeft === 0
        ? 'Ready'
        : preserve.crew > 0 && supply.fulfillment > 0
          ? 'Preserving'
          : 'Paused';
    }
    if (id === 'fibre') {
      if (campStock(camp, 'fibre') >= caps.fibre) return 'Full';
      if (!camp.fibre) return '';
      return camp.fibre.workLeft === 0
        ? 'Ready'
        : fibre.crew > 0 && supply.fulfillment > 0
          ? 'Producing'
          : 'Paused';
    }
    if (id === 'charcoal') {
      if (campStock(camp, 'charcoal') >= caps.charcoal) return 'Full';
      if (!camp.charcoal) return '';
      return camp.charcoal.workLeft === 0
        ? 'Ready'
        : charKilnCrew(camp) > 0 && supply.fulfillment > 0
          ? 'Preparing'
          : 'Paused';
    }
    if (id === 'lime') {
      if (campStock(camp, 'lime') >= caps.lime) return 'Full';
      if (!camp.lime) return '';
      return camp.lime.workLeft === 0
        ? 'Ready'
        : lime.crew > 0 && supply.fulfillment > 0
          ? 'Preparing'
          : 'Paused';
    }
    return undefined;
  };
  const resourceLabel = (id: CampResource) =>
    isProduct(id)
      ? materialName(id)
      : id === 'mechanicalPower'
        ? 'Mechanical Power'
        : id === 'electricalPower'
          ? 'Electrical Power'
          : id === 'computingPower'
            ? 'Computing Power'
            : id[0]!.toUpperCase() + id.slice(1);
  const pendingEvent = campEvents.find(
    (e) => e.id === camp.worldEvents?.pending?.id,
  );
  const hasHearth = (camp.buildings['human.hearth'] ?? 0) > 0;
  const visibleResources: CampResource[] = ['food', 'wood'];
  if (
    camp.discoveries['human.stoneworking'] ||
    workerSlots(camp, 'stoneworking') > 0 ||
    camp.resources.stone > 0
  )
    visibleResources.push('stone');
  if (
    hasHearth ||
    workerSlots(camp, 'studying') > 0 ||
    camp.resources.knowledge > 0
  )
    visibleResources.push('knowledge');
  if (
    camp.discoveries['human.brick_firing'] ||
    campStock(camp, 'bricks') > 0 ||
    camp.firing
  )
    visibleResources.push('bricks');
  if (
    camp.discoveries['human.drying'] ||
    campStock(camp, 'preserved') > 0 ||
    camp.preserving
  )
    visibleResources.push('preserved');
  if (
    camp.discoveries['human.fibre'] ||
    campStock(camp, 'fibre') > 0 ||
    camp.fibre
  )
    visibleResources.push('fibre');
  if (
    camp.discoveries['human.charcoal'] ||
    campStock(camp, 'charcoal') > 0 ||
    !!camp.charcoal
  )
    visibleResources.push('charcoal');
  if (
    camp.discoveries['human.lime_burning'] ||
    campStock(camp, 'lime') > 0 ||
    !!camp.lime
  )
    visibleResources.push('lime');
  if (
    camp.discoveries['human.portland_cement'] ||
    campStock(camp, 'concrete') > 0
  )
    visibleResources.push('concrete');
  if (
    camp.discoveries['human.steam_engine'] ||
    (camp.buildings['human.steam_engine'] ?? 0) > 0 ||
    campStock(camp, 'mechanicalPower') > 0
  )
    visibleResources.push('mechanicalPower');
  if (
    camp.buildings['human.aux_generator'] ||
    camp.discoveries['human.power_plant'] ||
    (camp.buildings['human.power_plant'] ?? 0) > 0 ||
    campStock(camp, 'electricalPower') > 0
  )
    visibleResources.push('electricalPower');
  if (
    camp.discoveries['human.silicon_purification'] ||
    (camp.buildings['human.semiconductor_fab'] ?? 0) > 0 ||
    campStock(camp, 'computingPower') > 0
  )
    visibleResources.push('computingPower');
  const manufacturingVisible =
    !!camp.manufacturing || products.some((id) => productAvailable(camp, id));
  for (const id of products)
    if (
      productAvailable(camp, id) ||
      campStock(camp, id) > 0 ||
      laneJob(camp, id)?.product === id
    )
      visibleResources.push(id);
  const built = campBuildings.filter(
    (b) =>
      b.maxCount !== undefined && (camp.buildings[b.id] ?? 0) >= b.maxCount,
  );
  const choices = campBuildings.filter(
    (b) => campBuildingAvailable(camp, b.id) && !built.includes(b),
  );
  const research = discoveries.filter(
    (d) => discoveryAvailable(camp, d.id) && !camp.discoveries[d.id],
  );
  const known = discoveries.filter((d) => camp.discoveries[d.id]);
  const other = Object.entries(camp.workers).filter(
    ([job, count]) => workerSlots(camp, job) === 0 && count > 0,
  );
  const inspect = (selection: Selection, pin: boolean, target: HTMLElement) => {
    if (pin || !pinned) {
      setAnchor(target);
      setSelected(selection);
      setPinned(pin);
    }
  };
  const buy = (id: CampBuildingId) => update((c) => buildCamp(c, id).camp);
  const learn = (id: DiscoveryId) => update((c) => discoverCamp(c, id).camp);
  const building =
    selected?.kind === 'building'
      ? campBuildings.find((b) => b.id === selected.id)
      : undefined;
  const discovery =
    selected?.kind === 'discovery'
      ? discoveries.find((d) => d.id === selected.id)
      : undefined;
  const buildingOwned =
    !!building &&
    building.maxCount !== undefined &&
    (camp.buildings[building.id] ?? 0) >= building.maxCount;
  const detail = building ?? discovery;
  const productivity = campProductivity(camp);
  const jobResource: Record<CampJob, string> = {
    foraging: 'Food',
    farming: 'Food',
    woodcutting: 'Wood',
    stoneworking: 'Stone',
    observing: 'Knowledge',
    studying: 'Knowledge',
  };
  const jobRate = (job: CampJob): number => {
    if (job === 'observing') {
      const workers = staffed(camp, job);
      return (
        productivity.observing *
        (workers + 0.5 * Math.min(workers, supply.grid.sent.homes * 8)) *
        supply.fulfillment
      );
    }
    const raw =
      (productivity[job] ?? 0) *
      (job === 'studying' ? studyWorkers(camp) : staffed(camp, job));
    // Food has no fulfillment penalty; wood, stone and knowledge slow while the
    // camp is underfed, so mirror that when naming each job's live output.
    return job === 'foraging' || job === 'farming'
      ? raw
      : raw * supply.fulfillment;
  };
  const jobHoverLabel = (job: CampJob): string | undefined => {
    const value = jobRate(job);
    return value <= 0.005 ? undefined : `+${n(value)} ${jobResource[job]}/s`;
  };
  const currentBuildingEffect = () => {
    if (!building) return discovery?.effect;
    switch (building.id) {
      case 'human.drying_rack':
        return (
          '+' +
          n(
            campCapacity({
              ...camp,
              buildings: {
                ...camp.buildings,
                [building.id]: (camp.buildings[building.id] ?? 0) + 1,
              },
            }).preserved - caps.preserved,
          ) +
          ' Preserved capacity · sun-dried: no fuel, runs on spare hands'
        );
      case 'human.wood_camp':
        return (
          building.effect +
          (camp.discoveries['human.rotational_forestry']
            ? ' · +20 Wood storage'
            : '')
        );
      case 'human.brick_house':
        return `+${camp.discoveries['human.bonded_brickwork'] ? 8 : 6} housing`;
      case 'human.shelter':
        return `+${camp.discoveries['human.timber_joinery'] ? 4 : 2} housing`;
      case 'human.hearth':
        return `+1 Observer slot · ${n(productivity.observing)} Knowledge/s each when fed · +25 Knowledge storage after the first`;
      case 'human.workshop':
        return `+1 Study slot · ${n(productivity.studying)} Knowledge/s each when fed`;
      case 'human.farm':
        return `+2 Farmer slots · ${n(productivity.farming)} Food/s each`;
      case 'human.stone_camp':
        return `+2 Stoneworker slots · ${n(productivity.stoneworking)} Stone/s each when fed`;
      case 'human.granary':
        return `+${camp.discoveries['human.pottery'] ? 360 : 180} Food storage per Granary`;
      case 'human.archive':
        return `+${camp.discoveries['human.written_records'] ? 100 : 50} Knowledge storage per Archive`;
      default:
        return building.effect;
    }
  };
  const memories = Object.entries(camp.discoveryRecord ?? {}).filter(
    ([id]) => camp.discoveries[id],
  );
  const memoryText = (
    memory: NonNullable<HumanCamp['discoveryRecord']>[string],
  ) =>
    `${memory.population} people · ${
      Object.entries(memory.jobs)
        .map(
          ([job, count]) =>
            `${count} ${campJobs.find((j) => j.id === job)?.name ?? (job === 'kiln_tending' ? 'Kiln tenders' : job)}`,
        )
        .join(' · ') || 'no productive assignments'
    }`;
  const discoveryButton = (d: (typeof discoveries)[number]) => (
    <StructureButton
      key={d.id}
      structure={{ ...d, maxCount: 1 }}
      count={0}
      verb="Discover"
      showCount={false}
      ok={canDiscover(camp, d.id)}
      onInspect={(pin, target) =>
        inspect({ kind: 'discovery', id: d.id }, pin, target)
      }
      onBuild={() => learn(d.id)}
    />
  );
  const renderBuildings = (entries: typeof campBuildings) =>
    entries.map((b) => (
      <StructureButton
        key={b.id}
        structure={b}
        count={camp.buildings[b.id] ?? 0}
        ok={canBuildCamp(camp, b.id)}
        reason={built.includes(b) ? 'Maxed' : undefined}
        onInspect={(pin, target) =>
          inspect({ kind: 'building', id: b.id }, pin, target)
        }
        onBuild={() => buy(b.id)}
      />
    ));
  const b = (id: string) => (camp.buildings['human.' + id] ?? 0) > 0;
  const d = (id: string) => camp.discoveries['human.' + id] === true;
  const advanced = d('stoneworking') || b('stone_camp') || b('farm');
  const guide: GuideStep[] = [
    {
      id: 'human.shelter',
      text: 'Build a Shelter for more people.',
      target: '#camp-buildings',
      done: b('shelter') || advanced,
    },
    {
      id: 'human.wood',
      text: 'Move a spare worker to woodcutting.',
      target: '#human-workers',
      done: camp.workers.woodcutting >= 2 || free === 0 || advanced,
    },
    {
      id: 'human.hearth',
      text: 'Build a Hearth to explore practical discoveries.',
      target: '#camp-buildings',
      done: b('hearth') || advanced,
    },
    {
      id: 'human.observe',
      text: 'Assign an Observer to gain Knowledge.',
      target: '#human-workers',
      done:
        camp.workers.observing + camp.workers.studying > 0 ||
        camp.resources.knowledge > 0 ||
        advanced,
    },
    {
      id: 'human.knowledge_supply',
      text: b('workshop')
        ? 'Assign an Observer or Study worker for Knowledge.'
        : 'Assign an Observer for Knowledge.',
      target: '#human-workers',
      done:
        !hasHearth ||
        supply.knowledge > 0 ||
        research.length === 0 ||
        research.some((d) => canDiscover(camp, d.id)),
    },
    {
      id: 'human.stoneworking',
      text: 'Discover Stoneworking.',
      target: '#camp-discoveries',
      done: d('stoneworking') || b('stone_camp'),
    },
    {
      id: 'human.stonecamp',
      text: 'Build a Stone Camp.',
      target: '#camp-buildings',
      done: b('stone_camp') || b('farm'),
    },
    {
      id: 'human.stoneworker',
      text: 'Assign a Stoneworker.',
      target: '#human-workers',
      done:
        camp.workers.stoneworking > 0 ||
        discoveryAvailable(camp, 'human.toolmaking') ||
        b('farm'),
    },
    {
      id: 'human.branch',
      text:
        discoveryAvailable(camp, 'human.cultivation') ||
        discoveryAvailable(camp, 'human.toolmaking')
          ? 'Discover farming, or improve your tools first.'
          : 'Gather food and stone to uncover practical discoveries.',
      target:
        discoveryAvailable(camp, 'human.cultivation') ||
        discoveryAvailable(camp, 'human.toolmaking')
          ? '#camp-discoveries'
          : '#human-workers',
      done: d('cultivation') || d('toolmaking'),
    },
    {
      id: 'human.cultivation',
      text: discoveryAvailable(camp, 'human.cultivation')
        ? 'Discover Cultivation to grow food more efficiently.'
        : 'Gather food to uncover Cultivation.',
      target: discoveryAvailable(camp, 'human.cultivation')
        ? '#camp-discoveries'
        : '#human-workers',
      done: d('cultivation') || b('farm'),
    },
    {
      id: 'human.farm',
      text: 'Build a Farm, then assign a Farmer.',
      target: '#camp-buildings',
      done: b('farm'),
    },
    {
      id: 'human.farmer',
      text: 'Move a Forager to farming.',
      target: '#human-workers',
      done: camp.workers.farming > 0,
    },
    {
      id: 'human.people',
      text:
        campHousing(camp) <= camp.resources.population
          ? 'Build a Shelter to welcome more people.'
          : 'Keep food and housing ready for eight people.',
      target:
        campHousing(camp) <= camp.resources.population
          ? '#camp-buildings'
          : '#human-workers',
      done: camp.resources.population >= 8,
    },
    {
      id: 'human.cooperation',
      text: 'Discover Cooperation.',
      target: '#camp-discoveries',
      done: d('cooperation') || b('meeting_hall'),
    },
    {
      id: 'human.village',
      text: 'Build a Meeting Hall to establish your village.',
      target: '#camp-buildings',
      done: camp.settlementProgress?.villageEstablished === true,
    },
  ].map((step) => ({
    ...step,
    done: step.done || camp.settlementProgress?.villageEstablished === true,
  }));
  const village = !!camp.settlementProgress?.villageEstablished;
  const running = activeOrders(camp);
  const lead = running[0];
  const waiting = running.filter(
    (j) => !j.workLeft || !manufacturingCrew(camp, j) || !supply.fulfillment,
  ).length;
  const jobs = [
    ['Manufacturing', lead, manufacturingCrew(camp, lead)],
    ['Bricks', camp.firing, kilnCrew(camp)],
    ['Charcoal', camp.charcoal, charKilnCrew(camp)],
    ['Lime', camp.lime, lime.crew],
    ['Food', camp.preserving, preserve.crew],
    ['Fibre', camp.fibre, fibre.crew],
    ['Wood', camp.woodland, coppice.crew],
  ] as const;
  const factoryRate = lead
    ? workshopSpeed(camp, lead.batches, supply.grid.sent.industry, lead.product)
    : 1;
  const activeJobs = jobs.filter(([, job]) => job);
  const trade = !!(
    camp.caravan ||
    camp.barge ||
    d('pack_trains') ||
    d('river_navigation')
  );
  const forest = !!(b('wood_camp') && d('coppicing'));
  const policies = forest || d('production_planning');
  const [showStocked, setShowStocked] = useState(false);
  const rules = camp.workshop?.rules ?? [];
  const shortages = rules.filter(
    (rule) => campStock(camp, rule.product) < rule.target,
  );
  const filterRules = rules.length > 5 && shortages.length < rules.length;
  const visibleRules = filterRules && !showStocked ? shortages : rules;
  const space = d('orbital_flight');
  const gridAvailable =
    b('aux_generator') || circuits.some((id) => connected(camp, id));
  const industryGroups = [
    { label: 'Workshop', show: manufacturingVisible, jobs: ['Manufacturing'] },
    {
      label: 'Kilns',
      show:
        ['brick_firing', 'charcoal', 'lime_burning', 'portland_cement'].some(
          d,
        ) ||
        camp.firing ||
        camp.charcoal ||
        camp.lime,
      jobs: ['Bricks', 'Charcoal', 'Lime', 'Concrete'],
    },
    {
      label: 'Power',
      show:
        gridAvailable ||
        steamEngines + powerPlants + fabs > 0 ||
        ['steam_engine', 'power_plant', 'transistor'].some(d),
      jobs: ['grid', 'mechanicalPower', 'electricalPower', 'computingPower'],
    },
    {
      label: 'Goods',
      show:
        ['drying', 'smoking', 'coppicing', 'fibre'].some(d) ||
        camp.woodland ||
        camp.fibre ||
        camp.preserving,
      jobs: ['Wood', 'Food', 'Fibre'],
    },
  ].filter((g) => g.show);
  const sections = village && industryGroups.length >= 3;
  const currentArea =
    industryGroups.find((g) => g.label === area)?.label ??
    industryGroups[0]?.label;
  const hide = (label: string) => sections && label !== currentArea;
  const views: View[] = ['City', 'Research'];
  const industrial = industryGroups.length > 0;
  if (industrial) views.push('Industry');
  if (village && trade) views.push('Trade');
  if (village && policies) views.push('Policies');
  if (village && space) views.push('Space');
  views.push('People');
  const active = views.includes(view) ? view : 'City';
  const select = (next: View) => {
    setSelected(null);
    setPinned(false);
    setQuery('');
    setDistrict('');
    setView(next);
    const strip = document.querySelector('.settlement-dock');
    if (
      strip &&
      ((strip.parentElement?.getBoundingClientRect().top ?? 0) < 0 ||
        strip.getBoundingClientRect().top > window.innerHeight - 150)
    )
      document
        .querySelector('.settlement-strip')
        ?.scrollIntoView({ block: 'start' });
  };
  const openJob = (label: string) => {
    const group = industryGroups.find((g) => g.jobs.includes(label));
    if (group) setArea(group.label);
    jump(
      label === 'Flight'
        ? 'Space'
        : label === 'Barge' || label === 'Trade'
          ? 'Trade'
          : 'Industry',
    );
    requestAnimationFrame(() =>
      document.getElementById('job-' + label)?.focus(),
    );
  };
  const panel = (name: View) =>
    village
      ? {
          id: 'panel-' + name,
          role: 'tabpanel',
          'aria-labelledby': 'tab-' + name,
          hidden: active !== name,
          tabIndex: 0,
        }
      : {};
  const campus = education(camp);
  const fields = discoveries.filter(
    (t) =>
      t.institution === 'human.university' &&
      t.requires?.includes('human.higher_learning') &&
      camp.discoveries[t.id],
  );
  const nextInstitute = discoveries.find(
    (t) =>
      t.institution &&
      !camp.discoveries[t.id] &&
      !camp.buildings[t.institution] &&
      t.requires?.every((r) => camp.discoveries[r]),
  );
  const readyResearch = research.filter((t) => canDiscover(camp, t.id));
  const nextTech =
    readyResearch.find((t) => t.id === 'human.precision_gauges') ??
    readyResearch[0] ??
    research[0];
  const pinnedStocks = visibleResources.filter((id) => pins.includes(id));
  const cityGroups = {
    ...(choices.some((b) => pins.includes(b.id))
      ? { Pinned: choices.filter((b) => pins.includes(b.id)).map((b) => b.id) }
      : {}),
    ...districts,
  };
  const history = (camp.history ?? []).filter(
    (event) => !compactLog || event.kind !== 'construction',
  );
  const latestNews = [...history]
    .reverse()
    .find((e) => e.kind === 'milestone' || e.kind === 'habitat');
  const jump = (target: View, id?: string) => {
    if (target === 'Industry' && id === 'grid') setArea('Power');
    select(target);
    document.getElementById('tab-' + target)?.focus({ preventScroll: true });
    if (id)
      requestAnimationFrame(() => {
        const el = document.getElementById('action-' + id);
        const group = el?.closest('details');
        if (group) group.open = true;
        el?.focus();
      });
  };
  const setup = (id: CampBuildingId) => {
    const facility = campBuildings.find((item) => item.id === id)!;
    return village && campBuildingAvailable(camp, id) ? (
      <button className="facility-link" onClick={() => jump('City', id)}>
        Find {facility.name} →
      </button>
    ) : (
      <p className="hint">Requires {facility.name}.</p>
    );
  };
  const filterField = (label: string) => (
    <input
      type="search"
      className="settlement-search"
      aria-label={label}
      placeholder={label}
      value={query}
      onChange={(event) => {
        setQuery(event.target.value);
        setDistrict('');
        if (view === 'City')
          document
            .querySelectorAll<HTMLDetailsElement>('.district')
            .forEach((el) => (el.open = true));
      }}
    />
  );
  const waitForBuild =
    building && !buildingOwned
      ? Object.entries(campBuildingCost(camp, building.id)).map(
          ([key, cost]) => {
            const resource = key as CampResource;
            const missing = cost - campStock(camp, resource);
            if (missing <= 0) return 0;
            if (cost > caps[resource] || rates[resource] <= 0) return Infinity;
            return missing / rates[resource];
          },
        )
      : [];
  const wait = Math.max(0, ...waitForBuild);
  return (
    <div className="origins-layout settlement-layout">
      <aside
        id="settlement-stock"
        className="resource-sidebar"
        aria-label="Settlement resources"
      >
        <h2>Resources</h2>
        {Object.entries({
          ...(pinnedStocks.length ? { Pinned: pinnedStocks } : {}),
          ...stockGroups,
        }).map(([name, keys]) => {
          const rows = visibleResources.filter(
            (id) =>
              keys.includes(id) &&
              (name === 'Pinned' || !pinnedStocks.includes(id)),
          );
          if (!rows.length) return null;
          const closed = folded.includes(name);
          return (
            <div key={name} className="stock-group">
              <button
                aria-expanded={!closed}
                aria-controls={'stocks-' + name}
                onClick={() =>
                  setFolded((old) =>
                    closed ? old.filter((x) => x !== name) : [...old, name],
                  )
                }
              >
                {name}
                <span aria-hidden="true">{closed ? '+' : '−'}</span>
              </button>
              <ul
                className="settlement-resources"
                id={'stocks-' + name}
                hidden={closed}
              >
                {rows.map((id) => (
                  <li key={id}>
                    <details>
                      <summary>
                        <span>{resourceLabel(id)}</span>
                        <strong
                          className={
                            caps[id] > 0 && campStock(camp, id) >= caps[id]
                              ? 'storage-full'
                              : undefined
                          }
                        >
                          {n(campStock(camp, id))}
                        </strong>
                        <small
                          className={
                            caps[id] > 0 && campStock(camp, id) >= caps[id]
                              ? 'storage-full'
                              : rates[id] > 0
                                ? 'stock-gain'
                                : rates[id] < 0
                                  ? 'cannot'
                                  : ''
                          }
                        >
                          {resourceStatus(id) ??
                            (caps[id] > 0 && campStock(camp, id) >= caps[id]
                              ? rates[id] === 0
                                ? 'Full'
                                : `${rate(rates[id])} · Full`
                              : id === 'bricks'
                                ? camp.firing
                                  ? camp.firing.workLeft === 0
                                    ? 'Ready'
                                    : kilnCrew(camp) > 0 &&
                                        supply.fulfillment > 0
                                      ? 'Firing'
                                      : 'Paused'
                                  : 'Made in Kilns'
                                : id === 'concrete'
                                  ? 'Mixed in batches'
                                  : rate(rates[id]))}
                        </small>
                      </summary>
                      <p>
                        Storage {caps[id]}
                        {caps[id] > 0 && campStock(camp, id) >= caps[id]
                          ? ' · Full'
                          : ''}
                      </p>
                      <p>
                        {isProduct(id)
                          ? recipes[id].use
                          : id === 'food'
                            ? [
                                `Food work +${n(supply.food)}/s`,
                                `demand −${n(supply.demand)}/s`,
                                supply.buildingUpkeep > 0
                                  ? `upkeep −${n(supply.buildingUpkeep)}/s`
                                  : null,
                                supply.foodNet >= 0
                                  ? `net +${n(supply.foodNet)}/s`
                                  : `net −${n(-supply.foodNet)}/s`,
                                supply.foodNet < 0
                                  ? `starvation in ~${Math.round(supply.runway)}s`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')
                            : id === 'bricks'
                              ? 'Fuel is paid when firing starts.'
                              : id === 'preserved'
                                ? 'Fresh shortfalls are bridged from the reserve up to capacity.'
                                : id === 'fibre'
                                  ? 'Fibre Sheds spin Wood into Fibre on spare hands.'
                                  : id === 'charcoal'
                                    ? 'Char Kilns burn Wood into Charcoal as a firing ingredient.'
                                    : id === 'lime'
                                      ? 'Lime Kilns burn Stone into Lime for plaster and lime-concrete.'
                                      : id === 'concrete'
                                        ? 'Mix Lime, Stone and Wood at a Cement Kiln and Concrete Mixer.'
                                        : `Production ${rate(supply[id])} · ${Math.round(
                                            supply.fulfillment * 100,
                                          )}% fed`}
                      </p>
                      {village && (
                        <button
                          className="pin-control"
                          onClick={() => toggle(id)}
                        >
                          {pins.includes(id) ? 'Unpin' : 'Pin'}{' '}
                          {resourceLabel(id)}
                        </button>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {!village && (
          <ul className="settlement-resources population-row">
            <li>
              <span>People</span>
              <strong>
                {camp.resources.population} / {campHousing(camp)}
              </strong>
              <small className={supply.starving ? 'cannot' : undefined}>
                {supply.starving ? 'Starving!' : 'Housing'}
              </small>
            </li>
          </ul>
        )}
      </aside>
      <section className="origins-main" aria-labelledby="human-h">
        <h2 id="human-h">
          {village ? 'Settlement' : 'A human community begins'}
        </h2>
        {village && (
          <>
            <div className="settlement-strip">
              <button onClick={() => jump('People')}>
                {camp.resources.population}/{campHousing(camp)} people · {free}{' '}
                unassigned
              </button>
              <a href="#settlement-log">
                {pendingEvent ? 'Event waiting' : 'Event log'} ↓
              </a>
            </div>
            {camp[mandate] && (
              <div className="guild-status">
                <span>
                  {camp[mandate].name} · {camp[mandate].remaining.length} orders
                  left ·{' '}
                  {Math.ceil(camp[mandate].until - camp.simulationSeconds)}s
                </span>
                <button onClick={() => update(takeOver)}>
                  Take back control
                </button>
              </div>
            )}
            <div className="village-tools">
              <Chronicle
                camp={camp}
                update={update}
                research={(id) => jump('Research', id)}
              />
              <Council
                camp={camp}
                staff={() => jump('People')}
                house={() => jump('City', 'human.shelter')}
              />
              <EconomicMemory
                camp={camp}
                jump={jump}
                openJob={openJob}
                showProduct={(p) => {
                  setChosen(p);
                  openJob('Manufacturing');
                }}
              />
              <ObjectivePanel
                key={camp.objective?.id}
                camp={camp}
                update={update}
                choices={choices}
                research={research}
                jump={jump}
                openJob={openJob}
                showProduct={(p) => {
                  setChosen(p);
                  openJob('Manufacturing');
                }}
              />
            </div>
            <div className="settlement-dock">
              <div className="pocket-stocks">
                <a href="#settlement-stock">Stocks ↑</a>
                {camp.objective && <a href="#objective-panel">Goal ↑</a>}
                {(pinnedStocks.length
                  ? pinnedStocks
                  : visibleResources.filter((id) =>
                      stockGroups.Essentials!.includes(id),
                    )
                ).map((id) => (
                  <a
                    key={id}
                    href="#settlement-stock"
                    className={
                      rates[id] < 0
                        ? 'cannot'
                        : caps[id] > 0 && campStock(camp, id) >= caps[id]
                          ? 'storage-full'
                          : ''
                    }
                  >
                    {resourceLabel(id)} <b>{n(campStock(camp, id))}</b>
                  </a>
                ))}
              </div>
              <SettlementTabs
                active={active}
                views={views}
                select={select}
                counts={{
                  City: choices.filter((item) => canBuildCamp(camp, item.id))
                    .length,
                  Research: readyResearch.length,
                  People: free,
                  Industry: activeJobs.length,
                  Trade: Number(!!camp.caravan) + Number(!!camp.barge),
                  Space: Number(!!camp.orbit?.flight),
                  Policies:
                    (camp.workshop?.rules.length ?? 0) +
                    Number(!!camp.forestry?.fixed),
                }}
              />
            </div>
            {(industrial || trade || space) && (
              <div className="work-strip">
                {camp.orbit?.flight && (
                  <button onClick={() => openJob('Flight')}>
                    Flight · {Math.ceil(camp.orbit.flight.remaining / 4)}s
                  </button>
                )}
                {!!camp.workshop?.queue.length && !lead && (
                  <button onClick={() => openJob('Manufacturing')}>
                    Queue · {camp.workshop.paused ? 'Paused' : 'Waiting'}
                  </button>
                )}
                {camp.barge && (
                  <button onClick={() => openJob('Barge')}>
                    Barge ·{' '}
                    {camp.barge.remainingMs
                      ? Math.ceil(camp.barge.remainingMs / 1000) + 's'
                      : 'Unload'}
                  </button>
                )}
                {camp.caravan && (
                  <button onClick={() => openJob('Trade')}>
                    Caravan ·{' '}
                    {camp.caravan.remainingMs
                      ? Math.ceil(camp.caravan.remainingMs / 1000) + 's'
                      : 'Unload'}
                  </button>
                )}
                {activeJobs.map(
                  ([label, job, crew]) =>
                    job &&
                    (label === 'Manufacturing' && running.length > 1 ? (
                      <button key={label} onClick={() => openJob(label)}>
                        {running.length} orders ·{' '}
                        {waiting ? waiting + ' waiting' : 'all running'}
                      </button>
                    ) : (
                      <button
                        key={label}
                        onClick={() => {
                          if (label === 'Manufacturing' && lead)
                            setChosen(lead.product);
                          openJob(label);
                        }}
                      >
                        {label === 'Manufacturing' && lead
                          ? materialName(lead.product)
                          : label}{' '}
                        ·{' '}
                        {label === 'Wood' && regrowing(camp)
                          ? 'Regrowing'
                          : job.workLeft === 0
                            ? 'Ready'
                            : crew && supply.fulfillment > 0
                              ? Math.ceil(
                                  job.workLeft /
                                    (crew *
                                      supply.fulfillment *
                                      (label === 'Manufacturing'
                                        ? factoryRate
                                        : 1)),
                                ) + 's'
                              : 'Paused'}
                      </button>
                    )),
                )}
                {steamEngines + powerPlants > 0 && !camp.resources.wood && (
                  <button className="cannot" onClick={() => jump('People')}>
                    Out of Wood
                  </button>
                )}
                {supply.grid.short > 1e-8 &&
                  !!camp.grid?.priority.length &&
                  (!fabs || fabFueled) && (
                    <button
                      className="cannot"
                      onClick={() => jump('Industry', 'grid')}
                    >
                      Brownout
                    </button>
                  )}
                {fabs > 0 && !fabFueled && (
                  <button
                    className="cannot"
                    onClick={() => openJob('computingPower')}
                  >
                    Grid empty
                  </button>
                )}
              </div>
            )}
          </>
        )}
        <div
          className="settlement-advice"
          onClick={(e) => {
            if (
              village &&
              e.target instanceof HTMLAnchorElement &&
              e.target.hash === '#human-workers'
            ) {
              e.preventDefault();
              jump('People');
            }
          }}
        >
          <Tutorial
            state={camp.tutorial}
            steps={guide}
            change={(tutorial) => update((c) => ({ ...c, tutorial }))}
            {...(supply.foodNet < -1e-10
              ? {
                  warning: supply.starving
                    ? 'Starvation! The camp is losing people — add food workers or a reserve now.'
                    : supply.fulfillment < 1
                      ? 'Food short. Assign food workers to restore production.'
                      : 'Food is falling. Assign more food workers.',
                }
              : {})}
          />
        </div>
        <div {...panel('People')}>
          <section aria-labelledby="human-workers">
            <h3 id="human-workers">
              Workers <span className="hint">{free} unassigned</span>
            </h3>
            <div className="camp-workers">
              {campJobs
                .filter((job) => workerSlots(camp, job.id) > 0)
                .map((job) => {
                  const slots = workerSlots(camp, job.id),
                    limited = slots !== Number.MAX_SAFE_INTEGER;
                  return (
                    <div
                      className="camp-job"
                      key={job.id}
                      title={jobHoverLabel(job.id)}
                    >
                      <span>{job.name}</span>
                      <button
                        aria-label={`Decrease ${job.name}`}
                        disabled={camp.workers[job.id] === 0}
                        onClick={() =>
                          update((c) => assignWorker(c, job.id, -1))
                        }
                      >
                        −
                      </button>
                      <strong
                        aria-label={
                          limited
                            ? `${camp.workers[job.id]} of ${slots} slots`
                            : undefined
                        }
                      >
                        {camp.workers[job.id]}
                        {limited ? `/${slots}` : ''}
                      </strong>
                      <button
                        aria-label={`Increase ${job.name}`}
                        disabled={free === 0 || camp.workers[job.id] >= slots}
                        onClick={() =>
                          update((c) => assignWorker(c, job.id, 1))
                        }
                      >
                        +
                      </button>
                    </div>
                  );
                })}
            </div>
            {campJobs.some(
              (job) =>
                workerSlots(camp, job.id) > 0 &&
                camp.workers[job.id] > workerSlots(camp, job.id),
            ) && (
              <p className="hint">
                Saved assignments above job capacity are retained. Only staffed
                slots produce; release spare workers with −.
              </p>
            )}
            {other.length > 0 && (
              <details>
                <summary>Other saved assignments</summary>
                {other.map(([job, count]) => (
                  <p key={job}>
                    {job}: {count}{' '}
                    <button
                      aria-label={`Release ${job}`}
                      onClick={() => update((c) => assignWorker(c, job, -1))}
                    >
                      −
                    </button>
                  </p>
                ))}
                <p>
                  Preserved from your save; these jobs need their buildings
                  before producing.
                </p>
              </details>
            )}
          </section>
          <p className="arrival-note">
            {arrival === 'housing'
              ? 'Arrivals paused · housing full'
              : arrival === 'food'
                ? 'Arrivals paused · build a food surplus'
                : `Next arrival in ${Math.ceil((CAMP.arrivalMs - camp.arrivalProgressMs) / 1000)}s`}
          </p>
        </div>
        <div {...panel('City')}>
          <section aria-labelledby="camp-buildings">
            <h3 id="camp-buildings">Buildings</h3>
            {village && choices.length > 12 && (
              <div className="city-filter">
                {filterField('Find a building')}
                <select
                  aria-label="Building district"
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    document
                      .querySelectorAll<HTMLDetailsElement>('.district')
                      .forEach((el) => (el.open = true));
                    setQuery('');
                  }}
                >
                  <option value="">All districts</option>
                  {Object.entries(cityGroups)
                    .filter(([, ids]) =>
                      choices.some((b) => ids.includes(b.id)),
                    )
                    .map(([name]) => (
                      <option key={name}>{name}</option>
                    ))}
                </select>
              </div>
            )}
            {village && query && !choices.some(match) && (
              <p>No matching buildings.</p>
            )}
            {village ? (
              Object.entries(cityGroups).map(([label, ids]) => {
                const entries = choices.filter(
                  (item) =>
                    ids.includes(item.id) &&
                    match(item) &&
                    (!district || !!query || district === label) &&
                    (label === 'Pinned' ||
                      (!!district && !query) ||
                      !pins.includes(item.id)),
                );
                return (
                  entries.length > 0 && (
                    <details open className="district" key={label}>
                      <summary>{label}</summary>
                      <ul className="structures">{renderBuildings(entries)}</ul>
                    </details>
                  )
                );
              })
            ) : (
              <ul className="structures">{renderBuildings(choices)}</ul>
            )}
            {built.length > 0 && (
              <details className="camp-built">
                <summary>Built · {built.length}</summary>
                <ul className="structures">{renderBuildings(built)}</ul>
              </details>
            )}
          </section>
        </div>
        <div {...panel('Research')}>
          {village && (nextInstitute || camp.buildings['human.school']) ? (
            <div className="campus">
              {camp.buildings['human.school'] ? (
                <span>
                  Library pairs {campus.pairs} · Study +{campus.studyBonus}%
                  {camp.buildings['human.laboratory']
                    ? ' · Staffed labs ' +
                      campus.labs +
                      ' · +' +
                      n(supply.labKnowledge) +
                      ' base Knowledge/s'
                    : ''}
                </span>
              ) : null}
              {!!camp.buildings['human.university'] && (
                <details>
                  <summary>Fields of study · {fields.length}/5</summary>
                  {fields.length === 0 && (
                    <p>Choose a field under Education.</p>
                  )}
                  {fields.map((t) => (
                    <p key={t.id}>
                      <strong>{t.name}</strong> · {t.effect}
                    </p>
                  ))}
                </details>
              )}
              {nextInstitute?.institution && (
                <span>
                  For {nextInstitute.name} {setup(nextInstitute.institution)}
                </span>
              )}
            </div>
          ) : null}
          {(hasHearth || research.length > 0 || known.length > 0) && (
            <section
              className="camp-discoveries"
              aria-labelledby="camp-discoveries"
            >
              <h3 id="camp-discoveries">Discoveries</h3>
              <ul className="structures">
                {research.filter((d) => !d.branch).map(discoveryButton)}
              </ul>
              {Array.from(
                new Set(research.map((item) => item.branch).filter(Boolean)),
              ).map((branch) => {
                const entries = research.filter((d) => d.branch === branch);
                return (
                  entries.length > 0 && (
                    <details open key={branch} className="research-branch">
                      <summary>{branch}</summary>
                      <ul className="structures">
                        {entries.map(discoveryButton)}
                      </ul>
                    </details>
                  )
                );
              })}
              {research.length === 0 &&
                !camp.settlementProgress?.villageEstablished && (
                  <p className="hint">
                    Gather materials and grow your community to find new
                    opportunities.
                  </p>
                )}
              {known.length > 0 && (
                <details className="camp-built">
                  <summary>Discovered · {known.length}</summary>
                  {village &&
                    known.length > 12 &&
                    filterField('Find a discovery')}
                  {village && query && !known.some(match) && (
                    <p>No matching discoveries.</p>
                  )}
                  <ul className="structures">
                    {known
                      .filter((item) => !village || match(item))
                      .map((d) => (
                        <StructureButton
                          key={d.id}
                          structure={{ ...d, maxCount: 1 }}
                          count={1}
                          verb="Discover"
                          showCount={false}
                          ok={false}
                          onInspect={(pin, target) =>
                            inspect(
                              { kind: 'discovery', id: d.id },
                              pin,
                              target,
                            )
                          }
                          onBuild={() => learn(d.id)}
                        />
                      ))}
                  </ul>
                </details>
              )}
            </section>
          )}
          {memories.length > 0 && (
            <details className="origin-help" aria-label="Learning history">
              <summary>How we learned · {memories.length}</summary>
              {memories.map(([id, memory]) => (
                <details key={id}>
                  <summary>
                    {discoveries.find((d) => d.id === id)?.name ?? id} ·{' '}
                    {Math.floor(memory.time / 60)}:
                    {String(Math.floor(memory.time % 60)).padStart(2, '0')}
                  </summary>
                  <p>{memoryText(memory)}</p>
                </details>
              ))}
              <p className="hint">
                A record of your choices. Earlier discoveries without a record
                keep their benefits.
              </p>
            </details>
          )}
          {camp.settlementProgress?.villageEstablished &&
            research.length === 0 && (
              <p className="hint">
                {d('machine_tools') && !d('precision_gauges')
                  ? 'Make Machine Parts in Industry to reveal Precision Gauges.'
                  : 'No new discoveries available. Keep expanding your settlement.'}
              </p>
            )}
        </div>
        {trade && (
          <div {...panel('Trade')}>
            <div className="industry-grid">
              {' '}
              {(camp.caravan || camp.discoveries['human.pack_trains']) && (
                <TradePanel camp={camp} update={update} setup={setup} />
              )}
              {(camp.barge || camp.discoveries['human.river_navigation']) && (
                <TradePanel river camp={camp} update={update} setup={setup} />
              )}
            </div>
          </div>
        )}
        {space && (
          <div {...panel('Space')}>
            <div className="industry-grid">
              <FlightControl
                onFuel={() => openJob('Charcoal')}
                camp={camp}
                update={update}
                setup={setup}
              />
            </div>
          </div>
        )}
        {village && policies && (
          <div {...panel('Policies')}>
            {d('production_planning') && (
              <section className="rule-index">
                <h3>Stock targets {camp.workshop?.paused ? '· Paused' : ''}</h3>
                {!camp.workshop?.rules.length && (
                  <p className="hint">
                    Select a product in Manufacturing and open Auto to set a
                    target.
                  </p>
                )}
                {filterRules && (
                  <button
                    className="stock-filter"
                    aria-pressed={showStocked}
                    onClick={() => setShowStocked(!showStocked)}
                  >
                    {showStocked
                      ? 'Show shortages only'
                      : 'Show all ' + rules.length + ' targets'}{' '}
                    · {shortages.length} below target
                  </button>
                )}
                {visibleRules.map((rule) => (
                  <button
                    key={rule.product}
                    onClick={() => {
                      setChosen(rule.product);
                      openJob('Manufacturing');
                      requestAnimationFrame(() => {
                        const details =
                          document.querySelector<HTMLDetailsElement>(
                            '#panel-Industry .stock-controls',
                          );
                        if (details) {
                          details.open = true;
                          details.querySelector('summary')?.focus();
                          details.scrollIntoView({ block: 'center' });
                        }
                      });
                    }}
                  >
                    <span>
                      {materialName(rule.product)}{' '}
                      {n(campStock(camp, rule.product))}/{rule.target}
                      {rule.robotic ? ' · robotic' : ''}
                    </span>
                    <small>
                      {campStock(camp, rule.product) >= rule.target
                        ? 'Stocked'
                        : camp.workshop?.paused
                          ? 'Paused'
                          : laneJob(camp, rule.product)?.product ===
                              rule.product
                            ? 'Running'
                            : camp.workshop?.queue.some(
                                  (j) =>
                                    lane(camp, j.product) ===
                                    lane(camp, rule.product),
                                )
                              ? 'After queue'
                              : stockPlan(camp, rule).reason || 'Ready'}{' '}
                      →
                    </small>
                  </button>
                ))}
                {manufacturingVisible && (
                  <button onClick={() => openJob('Manufacturing')}>
                    Manage in Manufacturing →
                  </button>
                )}
              </section>
            )}
            {forest && <ForestryOffice camp={camp} update={update} />}
          </div>
        )}
        {industrial && (
          <div {...panel('Industry')}>
            {sections && (
              <div
                className="area-switch"
                role="group"
                aria-label="Industry sections"
              >
                {industryGroups.map((g) => (
                  <button
                    key={g.label}
                    aria-pressed={currentArea === g.label}
                    onClick={() => setArea(g.label)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}
            <div className="industry-grid" hidden={hide('Workshop')}>
              <PublicWorks
                camp={camp}
                update={update}
                onFuel={() => openJob('Charcoal')}
              />
              {manufacturingVisible && (
                <ManufacturingPanel
                  chosen={chosen}
                  setChosen={setChosen}
                  onResearch={() => jump('Research', 'human.precision_gauges')}
                  camp={camp}
                  update={update}
                  setup={setup}
                  fulfillment={supply.fulfillment}
                />
              )}
            </div>
            <div className="industry-grid" hidden={hide('Kilns')}>
              {' '}
              {(camp.discoveries['human.brick_firing'] || camp.firing) && (
                <section aria-label="Brick firing" className="camp-firing">
                  <h3 id="job-Bricks" tabIndex={-1}>
                    Brick firing
                  </h3>
                  {camp.firing ? (
                    <>
                      <p>
                        {camp.firing.output} Bricks ·{' '}
                        {camp.firing.workLeft === 0
                          ? 'Ready · waiting for storage'
                          : kilnCrew(camp) > 0 && supply.fulfillment > 0
                            ? `~${Math.ceil(camp.firing.workLeft / (kilnCrew(camp) * supply.fulfillment))}s remaining`
                            : 'Paused · assign a fed Study worker'}
                      </p>
                      <p className="hint">
                        {kilnCrew(camp)} Study tending · {studyWorkers(camp)}{' '}
                        researching.{' '}
                        {camp.firing.charcoal !== undefined
                          ? 'Charcoal paid · ' + camp.firing.charcoal
                          : 'Fuel paid · ' + camp.firing.woodPaid + ' Wood'}
                      </p>
                    </>
                  ) : !b('kiln') ? (
                    setup('human.kiln')
                  ) : (
                    <>
                      <div className="firing-actions">
                        <label>
                          Batch{' '}
                          <select
                            aria-label="Firing batch"
                            value={batches}
                            onChange={(event) =>
                              setBatches(
                                Number(event.target.value) as 1 | 5 | 25,
                              )
                            }
                          >
                            <option value={1}>4 Bricks</option>
                            <option value={5}>20 Bricks</option>
                            <option value={25}>100 Bricks</option>
                          </select>
                        </label>
                        {charcoalRelevant && (
                          <label>
                            Fuel{' '}
                            <select
                              aria-label="Firing fuel"
                              value={firingFuel}
                              onChange={(event) =>
                                setFiringFuel(
                                  event.target.value as 'wood' | 'charcoal',
                                )
                              }
                            >
                              <option value="wood">Wood</option>
                              <option value="charcoal">Charcoal</option>
                            </select>
                          </label>
                        )}
                        <button
                          disabled={!preview.canStart}
                          onClick={() =>
                            update((current) =>
                              startFiring(current, batches, firingFuel),
                            )
                          }
                        >
                          Fire {preview.output} Bricks
                        </button>
                        <span
                          className={
                            firingFuel === 'charcoal'
                              ? campStock(camp, 'charcoal') >= preview.charcoal
                                ? 'cost-ready'
                                : 'cannot'
                              : camp.resources.wood >= preview.wood
                                ? 'cost-ready'
                                : 'cannot'
                          }
                        >
                          {firingFuel === 'charcoal'
                            ? `${preview.charcoal} Charcoal`
                            : `${preview.wood} Wood`}
                        </span>
                      </div>
                      {preview.crew > 0 && (
                        <p className="hint">
                          {supply.fulfillment > 0
                            ? `~${Math.ceil(preview.work / (preview.crew * supply.fulfillment))}s · ${preview.crew} Study will pause research`
                            : 'Feed assigned workers to start.'}
                        </p>
                      )}
                      {preview.crew === 0 ? (
                        <p className="hint">Needs a free Study worker.</p>
                      ) : (
                        campCapacity(camp).bricks - campStock(camp, 'bricks') <
                          preview.output && (
                          <p className="hint">
                            Expand storage or choose a smaller batch.
                          </p>
                        )
                      )}
                    </>
                  )}
                </section>
              )}
            </div>
            <div className="industry-grid" hidden={hide('Goods')}>
              {(camp.discoveries['human.coppicing'] || camp.woodland) && (
                <section aria-label="Coppicing" className="camp-coppicing">
                  <h3 id="job-Wood" tabIndex={-1}>
                    Coppicing
                  </h3>
                  {camp.woodland ? (
                    <>
                      <p>
                        {camp.woodland.woodGained} Wood{' '}
                        {camp.woodland.stored ? 'gained' : 'pending'} ·{' '}
                        {regrowing(camp)
                          ? d('rotational_forestry')
                            ? 'Regrowing · Woodcutters at 75%'
                            : 'Regrowing · Woodcutters halved'
                          : coppice.crew > 0 && supply.fulfillment > 0
                            ? 'Harvesting on spare hands'
                            : 'Paused · needs food and spare hands'}
                      </p>
                      <p className="hint">
                        {regrowing(camp)
                          ? 'The cut stand regrows; re-coppice only after it recovers.'
                          : 'No fuel; spare hands turn the stand into stored Wood.'}
                      </p>
                    </>
                  ) : !b('wood_camp') ? (
                    setup('human.wood_camp')
                  ) : (
                    <>
                      <div className="firing-actions">
                        <label>
                          Batch{' '}
                          <select
                            aria-label="Coppice batch"
                            value={coppiceBatches}
                            onChange={(event) =>
                              setCoppiceBatches(
                                Number(event.target.value) as 0.5 | 1 | 5 | 25,
                              )
                            }
                          >
                            {camp.forestry && (
                              <option value={0.5}>10 Wood</option>
                            )}
                            <option value={1}>20 Wood</option>
                            <option value={5}>100 Wood</option>
                            <option value={25}>500 Wood</option>
                          </select>
                        </label>
                        <button
                          disabled={!coppice.canStart}
                          onClick={() =>
                            update((current) =>
                              startCoppice(current, coppiceBatches),
                            )
                          }
                        >
                          Coppice {coppice.output} Wood
                        </button>
                        <span className="hint">No fuel · spare hands</span>
                      </div>
                      {coppice.crew > 0 && supply.fulfillment > 0 && (
                        <p className="hint">
                          ~
                          {Math.ceil(
                            coppice.work / (coppice.crew * supply.fulfillment),
                          )}
                          s · then the stand regrows,{' '}
                          {d('rotational_forestry')
                            ? 'Woodcutters at 75%'
                            : 'halving Woodcutters'}
                        </p>
                      )}
                      {campCapacity(camp).wood - campStock(camp, 'wood') <
                      coppice.output ? (
                        <p className="hint">
                          Expand wood storage or choose a smaller batch.
                        </p>
                      ) : null}
                    </>
                  )}
                  {village && forest && (
                    <button onClick={() => jump('Policies')}>
                      Forestry policies →
                    </button>
                  )}
                </section>
              )}
            </div>
            <div className="industry-grid" hidden={hide('Kilns')}>
              {' '}
              {(camp.discoveries['human.charcoal'] || camp.charcoal) && (
                <section aria-label="Char burning" className="camp-charcoal">
                  <h3 id="job-Charcoal" tabIndex={-1}>
                    Char burning
                  </h3>
                  {camp.charcoal ? (
                    <>
                      <p>
                        {camp.charcoal.output} Charcoal ·{' '}
                        {camp.charcoal.workLeft === 0
                          ? 'Ready · waiting for storage'
                          : charKilnCrew(camp) > 0 && supply.fulfillment > 0
                            ? `~${Math.ceil(
                                camp.charcoal.workLeft /
                                  (charKilnCrew(camp) * supply.fulfillment),
                              )}s remaining`
                            : 'Paused · assign a fed Study worker'}
                      </p>
                      <p className="hint">
                        {charKilnCrew(camp)} Study tending ·{' '}
                        {studyWorkers(camp)} researching. Paid{' '}
                        {camp.charcoal.woodPaid} Wood.
                      </p>
                    </>
                  ) : !b('char_kiln') ? (
                    setup('human.char_kiln')
                  ) : (
                    <>
                      <div className="firing-actions">
                        <label>
                          Batch{' '}
                          <select
                            aria-label="Charcoal batch"
                            value={charcoalBatches}
                            onChange={(event) =>
                              setCharcoalBatches(
                                Number(event.target.value) as 1 | 5 | 25,
                              )
                            }
                          >
                            <option value={1}>4 Charcoal</option>
                            <option value={5}>20 Charcoal</option>
                            <option value={25}>100 Charcoal</option>
                          </select>
                        </label>
                        <button
                          disabled={!charcoal.canStart}
                          onClick={() =>
                            update((current) =>
                              startCharcoal(current, charcoalBatches),
                            )
                          }
                        >
                          Prepare {charcoal.output} Charcoal
                        </button>
                        <span
                          className={
                            camp.resources.wood >= charcoal.wood
                              ? 'cost-ready'
                              : 'cannot'
                          }
                        >
                          {charcoal.wood} Wood
                        </span>
                      </div>
                      {charcoal.crew > 0 && supply.fulfillment > 0 && (
                        <p className="hint">
                          ~
                          {Math.ceil(
                            charcoal.work /
                              (charcoal.crew * supply.fulfillment),
                          )}
                          s · then {charcoal.output} Charcoal is banked
                        </p>
                      )}
                      {charcoal.crew === 0 ? (
                        <p className="hint">Needs a free Study worker.</p>
                      ) : (
                        campCapacity(camp).charcoal -
                          campStock(camp, 'charcoal') <
                          charcoal.output && (
                          <p className="hint">
                            Expand storage or choose a smaller batch.
                          </p>
                        )
                      )}
                    </>
                  )}
                </section>
              )}
              {(camp.discoveries['human.lime_burning'] || camp.lime) && (
                <section aria-label="Lime burning" className="camp-lime">
                  <h3 id="job-Lime" tabIndex={-1}>
                    Lime burning
                  </h3>
                  {camp.lime ? (
                    <>
                      <p>
                        {camp.lime.output} Lime ·{' '}
                        {camp.lime.workLeft === 0
                          ? 'Ready · waiting for storage'
                          : lime.crew > 0 && supply.fulfillment > 0
                            ? `~${Math.ceil(
                                camp.lime.workLeft /
                                  (lime.crew * supply.fulfillment),
                              )}s remaining`
                            : 'Paused · assign a fed Study worker'}
                      </p>
                      <p className="hint">
                        {lime.crew} Study tending · {studyWorkers(camp)}{' '}
                        researching. Paid {camp.lime.stonePaid} Stone.
                      </p>
                    </>
                  ) : !b('lime_kiln') ? (
                    setup('human.lime_kiln')
                  ) : (
                    <>
                      <div className="firing-actions">
                        <label>
                          Batch{' '}
                          <select
                            aria-label="Lime batch"
                            value={limeBatches}
                            onChange={(event) =>
                              setLimeBatches(
                                Number(event.target.value) as 1 | 5 | 25,
                              )
                            }
                          >
                            <option value={1}>4 Lime</option>
                            <option value={5}>20 Lime</option>
                            <option value={25}>100 Lime</option>
                          </select>
                        </label>
                        <button
                          disabled={!lime.canStart}
                          onClick={() =>
                            update((current) => startLime(current, limeBatches))
                          }
                        >
                          Prepare {lime.output} Lime
                        </button>
                        <span
                          className={
                            camp.resources.stone >= lime.stone
                              ? 'cost-ready'
                              : 'cannot'
                          }
                        >
                          {lime.stone} Stone
                        </span>
                      </div>
                      {lime.crew > 0 && supply.fulfillment > 0 && (
                        <p className="hint">
                          ~
                          {Math.ceil(
                            lime.work / (lime.crew * supply.fulfillment),
                          )}
                          s · then {lime.output} Lime is banked
                        </p>
                      )}
                      {lime.crew === 0 ? (
                        <p className="hint">Needs a free Study worker.</p>
                      ) : (
                        campCapacity(camp).lime - campStock(camp, 'lime') <
                          lime.output && (
                          <p className="hint">
                            Expand storage or choose a smaller batch.
                          </p>
                        )
                      )}
                    </>
                  )}
                </section>
              )}
              {camp.discoveries['human.portland_cement'] && (
                <section aria-label="Concrete mixing">
                  <h3 id="job-Concrete" tabIndex={-1}>
                    Concrete mixing
                  </h3>
                  <div className="firing-actions">
                    <button
                      disabled={!!concrete.reason}
                      onClick={() => update(mixConcrete)}
                    >
                      Mix {concrete.output} Concrete
                    </button>
                    <span>
                      {concrete.lime} Lime · {concrete.stone} Stone ·{' '}
                      {concrete.wood} Wood
                    </span>
                  </div>
                  {concrete.reason && <p className="hint">{concrete.reason}</p>}
                </section>
              )}
            </div>
            <div className="industry-grid" hidden={hide('Power')}>
              {' '}
              <GridPanel camp={camp} update={update} grid={supply.grid} />
              {(steamEngines > 0 || camp.discoveries['human.steam_engine']) && (
                <section aria-label="Steam power" className="camp-steam">
                  <h3 id="job-mechanicalPower" tabIndex={-1}>
                    Steam power
                  </h3>
                  <p>
                    {steamEngines} engine
                    {steamEngines === 1 ? '' : 's'} ·{' '}
                    {n(supply.mechanicalPower)} Mk/s
                    {supply.grid.sent.motors > 0 &&
                      ' including ' +
                        n(supply.grid.sent.motors * 2) +
                        ' from motors'}
                    {camp.chronicle?.river?.use === 'mill' &&
                      ' including 0.25 from the Watermill'}
                  </p>
                  <p className="hint">
                    {steamEngines === 0
                      ? 'Build a Steam Engine to turn Wood into Mechanical Power.'
                      : steamFueled
                        ? 'Burning Wood: powers Woodcutting and automates it. Stalls when fuel runs out.'
                        : 'Stalled — Wood fuel is out. The engines stop until there is Wood to burn.'}
                  </p>
                </section>
              )}
              {(powerPlants > 0 || camp.discoveries['human.power_plant']) && (
                <section aria-label="Electricity" className="camp-electricity">
                  <h3 id="job-electricalPower" tabIndex={-1}>
                    Electricity
                  </h3>
                  <p>
                    {powerPlants} plant
                    {powerPlants === 1 ? '' : 's'} · {n(supply.electricalPower)}{' '}
                    Ek/s
                  </p>
                  <p className="hint">
                    {powerPlants === 0
                      ? 'Build a Power Plant to turn Wood into Electrical Power.'
                      : powerFueled
                        ? 'Burning Wood: multiplies quarrying. Stalls when fuel runs out.'
                        : 'Stalled — Wood fuel is out. The plants stop until there is Wood to burn.'}
                  </p>
                </section>
              )}
              {(fabs > 0 || camp.discoveries['human.transistor']) && (
                <section aria-label="Computing" className="camp-computing">
                  <h3 id="job-computingPower" tabIndex={-1}>
                    Computing
                  </h3>
                  <p>
                    {fabs} fab
                    {fabs === 1 ? '' : 's'} · {n(supply.computingPower)} Gf/s
                  </p>
                  <p className="hint">
                    {fabs === 0
                      ? 'Build a Semiconductor Fab to accelerate research.'
                      : fabFueled
                        ? 'Powered Fabs boost research and supply computing for Processors and Designs.'
                        : 'Stalled — the Electrical grid is drained. The fabs stop until there is power.'}
                  </p>
                </section>
              )}
            </div>
            <div className="industry-grid" hidden={hide('Goods')}>
              {' '}
              {(camp.discoveries['human.drying'] ||
                camp.discoveries['human.smoking'] ||
                camp.preserving) && (
                <section
                  aria-label="Food preservation"
                  className="camp-preserving"
                >
                  <h3 id="job-Food" tabIndex={-1}>
                    Food preservation
                  </h3>
                  {camp.preserving ? (
                    <>
                      <p>
                        {camp.preserving.output} Food ·{' '}
                        {camp.preserving.workLeft === 0
                          ? 'Ready · waiting for storage'
                          : preserve.crew > 0 && supply.fulfillment > 0
                            ? `~${Math.ceil(
                                camp.preserving.workLeft /
                                  (preserve.crew * supply.fulfillment),
                              )}s remaining`
                            : supply.fulfillment === 0
                              ? 'Paused · restore food'
                              : 'Paused · keep a spare hand'}
                      </p>
                      <p className="hint">
                        {preserve.crew} spare hands tending · Paid{' '}
                        {camp.preserving.output} Food
                        {camp.preserving.woodPaid > 0
                          ? ' + ' + camp.preserving.woodPaid + ' Wood'
                          : ''}
                      </p>
                    </>
                  ) : preserve.output === 0 ? (
                    setup('human.drying_rack')
                  ) : (
                    <>
                      <div className="firing-actions">
                        <label>
                          Batch{' '}
                          <select
                            aria-label="Preserving batch"
                            value={preserveBatches}
                            onChange={(event) =>
                              setPreserveBatches(
                                Number(event.target.value) as 1 | 5 | 25,
                              )
                            }
                          >
                            <option value={1}>{preserve.output} Food</option>
                            <option value={5}>
                              {preserve.output * 5} Food
                            </option>
                            <option value={25}>
                              {preserve.output * 25} Food
                            </option>
                          </select>
                        </label>
                        <button
                          disabled={!preserve.canStart}
                          onClick={() =>
                            update((current) =>
                              startPreserve(current, preserveBatches),
                            )
                          }
                        >
                          Preserve {preserve.output} Food
                        </button>
                        <span
                          className={
                            camp.resources.wood >= preserve.wood
                              ? 'cost-ready'
                              : 'cannot'
                          }
                        >
                          {preserve.wood} Wood
                        </span>
                      </div>
                      {preserve.output > 0 &&
                      camp.resources.food < preserve.output ? (
                        <p className="hint">
                          Needs a fresh surplus of {n(preserve.output)} food to
                          begin.
                        </p>
                      ) : null}
                      {preserve.crew > 0 ? (
                        <p className="hint">
                          {supply.fulfillment > 0
                            ? `~${Math.ceil(
                                preserve.work /
                                  (preserve.crew * supply.fulfillment),
                              )}s · ${preserve.crew} spare hands will be busy`
                            : 'Feed assigned workers to start.'}
                        </p>
                      ) : (
                        <p className="hint">Keep a spare hand free.</p>
                      )}
                      {preserve.output > 0 &&
                        campCapacity(camp).preserved -
                          campStock(camp, 'preserved') <
                          preserve.output && (
                          <p className="hint">
                            Expand storage or choose a smaller batch.
                          </p>
                        )}
                    </>
                  )}
                </section>
              )}
              {(camp.discoveries['human.fibre'] || camp.fibre) && (
                <section aria-label="Fibre weaving" className="camp-fibre">
                  <h3 id="job-Fibre" tabIndex={-1}>
                    Fibre weaving
                  </h3>
                  {camp.fibre ? (
                    <>
                      <p>
                        {camp.fibre.output} Fibre ·{' '}
                        {camp.fibre.workLeft === 0
                          ? 'Ready · waiting for storage'
                          : fibre.crew > 0 && supply.fulfillment > 0
                            ? `~${Math.ceil(
                                camp.fibre.workLeft /
                                  (fibre.crew * supply.fulfillment),
                              )}s remaining`
                            : supply.fulfillment === 0
                              ? 'Paused · restore food'
                              : 'Paused · keep a spare hand'}
                      </p>
                      <p className="hint">
                        {fibre.crew} spare hands tending · Paid{' '}
                        {camp.fibre.woodPaid} Wood.
                      </p>
                    </>
                  ) : !b('fibre_shed') ? (
                    setup('human.fibre_shed')
                  ) : (
                    <>
                      <div className="firing-actions">
                        <label>
                          Batch{' '}
                          <select
                            aria-label="Fibre batch"
                            value={fibreBatches}
                            onChange={(event) =>
                              setFibreBatches(
                                Number(event.target.value) as 1 | 5 | 25,
                              )
                            }
                          >
                            <option value={1}>{fibre.output} Fibre</option>
                            <option value={5}>{fibre.output * 5} Fibre</option>
                            <option value={25}>
                              {fibre.output * 25} Fibre
                            </option>
                          </select>
                        </label>
                        <button
                          disabled={!fibre.canStart}
                          onClick={() =>
                            update((current) =>
                              startFibre(current, fibreBatches),
                            )
                          }
                        >
                          Prepare {fibre.output} Fibre
                        </button>
                        <span
                          className={
                            camp.resources.wood >= fibre.wood
                              ? 'cost-ready'
                              : 'cannot'
                          }
                        >
                          {fibre.wood} Wood
                        </span>
                      </div>
                      {fibre.crew > 0 ? (
                        <p className="hint">
                          {supply.fulfillment > 0
                            ? `~${Math.ceil(
                                fibre.work / (fibre.crew * supply.fulfillment),
                              )}s · ${fibre.crew} spare hands will be busy`
                            : 'Feed assigned workers to start.'}
                        </p>
                      ) : (
                        <p className="hint">Keep a spare hand free.</p>
                      )}
                      {fibre.output > 0 &&
                        campCapacity(camp).fibre - campStock(camp, 'fibre') <
                          fibre.output && (
                          <p className="hint">
                            Expand storage or choose a smaller batch.
                          </p>
                        )}
                    </>
                  )}
                </section>
              )}
            </div>
          </div>
        )}
        {detail && (
          <FloatingInspector
            anchor={anchor}
            pinned={pinned}
            label={building ? 'Building details' : 'Discovery details'}
            onDismiss={() => {
              setSelected(null);
              setPinned(false);
            }}
          >
            <div className="inspector-header">
              <h3>{detail.name}</h3>
              <button
                data-close-inspector
                aria-label={
                  building
                    ? 'Close building details'
                    : 'Close discovery details'
                }
                onClick={() => {
                  setSelected(null);
                  setPinned(false);
                }}
              >
                Close
              </button>
            </div>
            {building && !buildingOwned ? (
              <p>
                {Object.entries(campBuildingCost(camp, building.id))
                  .filter(([, value]) => value > 0)
                  .map(([id, value]) => (
                    <span
                      className={
                        campStock(camp, id as CampResource) >= value
                          ? 'cost-ready'
                          : 'cannot'
                      }
                      key={id}
                    >
                      {n(value)} {id === 'parts' ? 'Machine Parts' : id}{' '}
                    </span>
                  ))}
              </p>
            ) : (
              discovery && (
                <p
                  className={
                    camp.resources.knowledge >= discovery.knowledge
                      ? 'cost-ready'
                      : 'cannot'
                  }
                >
                  {discovery.knowledge} Knowledge
                  {!camp.discoveries[discovery.id] &&
                    camp.resources.knowledge < discovery.knowledge && (
                      <small className="research-wait">
                        {discovery.knowledge > caps.knowledge
                          ? ' · Expand Knowledge storage'
                          : rates.knowledge > 0
                            ? ` · ~${Math.ceil((discovery.knowledge - camp.resources.knowledge) / rates.knowledge)}s at current rate`
                            : ' · Production paused'}
                      </small>
                    )}
                </p>
              )
            )}
            {wait > 0 && Number.isFinite(wait) && (
              <small>~{Math.ceil(wait)}s at current rates</small>
            )}
            <p>{currentBuildingEffect()}</p>
            {building &&
              Object.entries(campBuildingCost(camp, building.id)).some(
                ([resource, cost]) => cost > caps[resource as CampResource],
              ) && (
                <p className="hint">Expand material storage with Storeyards.</p>
              )}
            {pinned && discovery?.requires && (
              <p className="hint">
                Builds on{' '}
                {discovery.requires
                  .map((id) => discoveries.find((d) => d.id === id)!.name)
                  .join(' + ')}
                .
              </p>
            )}
            {pinned && discovery?.science && (
              <details>
                <summary>Science note</summary>
                <p>{discovery.science}</p>
              </details>
            )}
            {pinned && discovery && camp.discoveryRecord?.[discovery.id] && (
              <p className="hint">
                When we learned:{' '}
                {memoryText(camp.discoveryRecord[discovery.id]!)}.
              </p>
            )}
            {building ? (
              <button
                disabled={!canBuildCamp(camp, building.id)}
                onClick={() => buy(building.id)}
              >
                {buildingOwned ? 'Built' : `Build one ${building.name}`}
              </button>
            ) : (
              discovery && (
                <button
                  disabled={!canDiscover(camp, discovery.id)}
                  onClick={() => learn(discovery.id)}
                >
                  {camp.discoveries[discovery.id]
                    ? 'Discovered'
                    : `Discover ${discovery.name}`}
                </button>
              )
            )}
            {pinned && building && village && !buildingOwned && (
              <button
                className="pin-control"
                onClick={() => {
                  toggle(building.id);
                  setDistrict('');
                  setSelected(null);
                  setPinned(false);
                }}
              >
                {pins.includes(building.id) ? 'Unpin' : 'Pin'} {building.name}
              </button>
            )}
            {pinned &&
              village &&
              ((building && !buildingOwned) ||
                (discovery && !camp.discoveries[discovery.id])) && (
                <button
                  onClick={() => {
                    if (building)
                      update((c) => ({
                        ...c,
                        objective: {
                          kind: 'build',
                          id: building.id,
                          target: (c.buildings[building.id] ?? 0) + 1,
                        },
                      }));
                    else if (discovery)
                      update((c) => ({
                        ...c,
                        objective: { kind: 'research', id: discovery.id },
                      }));
                    setPinned(false);
                    setSelected(null);
                    requestAnimationFrame(() =>
                      document.getElementById('objective-panel')?.focus(),
                    );
                  }}
                >
                  {camp.objective ? 'Replace goal' : 'Set as goal'}
                </button>
              )}
          </FloatingInspector>
        )}
        <details className="origin-help">
          <summary>Help</summary>
          <p>
            Everyone eats, including unassigned people. Foragers and Farmers
            supply food. Materials and Knowledge require assigned workers and
            food; buildings open specialist slots. A Shelter adds room, not
            workers. New people arrive fed and housed, then wait for your
            assignment. Discoveries are permanent and spend Knowledge only when
            you choose them. Sustained starvation can cost people after reserves
            run out. Progress pauses when hidden or closed.
          </p>
          <details>
            <summary>Science note</summary>
            <p>
              This is a compressed game, not a historical timeline. People
              already use fire and basic tools; the Hearth represents shared
              study, and Stoneworking organises local production. Knowledge
              points and fixed yields are game simplifications.
            </p>
          </details>
        </details>
        <button className="return-origins" onClick={returnOrigins}>
          Return to colony
        </button>
      </section>
      <aside
        id="settlement-log"
        tabIndex={-1}
        className="activity-sidebar"
        aria-label="Settlement activity"
      >
        {village && (!camp.objective || supply.foodNet < 0) && (
          <details
            className="next-step"
            open={supply.foodNet < 0 || known.length < 25}
          >
            <summary>
              {supply.foodNet < 0 ? 'Food warning' : 'Suggestions'}
            </summary>
            {supply.foodNet < 0 ? (
              <button onClick={() => jump('People')}>
                Restore food supply
              </button>
            ) : nextTech ? (
              <button onClick={() => jump('Research', nextTech.id)}>
                {nextTech.name} · {nextTech.knowledge} Knowledge
              </button>
            ) : d('transistor') && !fabs ? (
              <button onClick={() => jump('City', 'human.semiconductor_fab')}>
                Build a Semiconductor Fab
              </button>
            ) : (
              <button onClick={() => jump('People')}>
                {free ? 'Assign workers' : 'Review staffing'}
              </button>
            )}
          </details>
        )}
        <h2>Event log</h2>
        {pendingEvent && camp.worldEvents?.pending && (
          <section
            className="camp-opportunity"
            aria-label="Settlement opportunity"
          >
            <h3>{pendingEvent.title}</h3>
            <p>{pendingEvent.text}</p>
            {pendingEvent.choices!.map((choice) => {
              const preview = eventChoicePreview(camp, choice.id, caps)!;
              const canChoose =
                preview.affordable &&
                Object.values(preview.actual).some((n) => n! > 0);
              return (
                <div key={choice.id} className="event-choice">
                  <button
                    disabled={!canChoose}
                    onClick={() => {
                      const sequence = camp.worldEvents!.pending!.sequence;
                      update((c) =>
                        resolveCampEvent(
                          c,
                          sequence,
                          choice.id,
                          campCapacity(c),
                        ),
                      );
                    }}
                  >
                    {choice.name}
                  </button>
                  <small>
                    Cost{' '}
                    {Object.entries(choice.cost)
                      .map(([id, n]) => `${n} ${id}`)
                      .join(', ')}{' '}
                    ·{' '}
                    {preview.affordable
                      ? eventGainText(preview.actual)
                      : 'Not affordable'}
                  </small>
                </div>
              );
            })}
            <button
              onClick={() => {
                const sequence = camp.worldEvents!.pending!.sequence;
                update((c) =>
                  resolveCampEvent(c, sequence, 'decline', campCapacity(c)),
                );
              }}
            >
              Decline
            </button>
            <small>No deadline. Your camp keeps working.</small>
          </section>
        )}
        {village && latestNews && history.at(-1) !== latestNews && (
          <p className="recent-highlight">{latestNews.message}</p>
        )}
        <label className="log-filter">
          <input
            type="checkbox"
            checked={compactLog}
            onChange={(event) => setCompactLog(event.target.checked)}
          />{' '}
          Hide construction
        </label>
        <ol className="event-log">
          {[...history]
            .reverse()
            .filter(
              (e) =>
                !village || history.at(-1) === latestNews || e !== latestNews,
            )
            .map((event, i) => (
              <li key={i} data-kind={event.kind}>
                <p>{event.message}</p>
              </li>
            ))}
        </ol>
      </aside>
    </div>
  );
}
