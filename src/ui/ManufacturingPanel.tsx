import { ArtisanGuild } from './ArtisanGuild';
import {
  activeOrders,
  laneJob,
  site,
  sectorFor,
  lane,
  sectors,
} from '../engine/lines';
import { campBuildingAvailable } from '../engine/settlement';
import { WorkshopList, StockControls } from './WorkshopControls';
import { useState, type ReactNode } from 'react';
import type { HumanCamp } from '../engine/campaign';
import {
  products,
  queueLimit,
  recipes,
  orderTerms,
  type Product,
  type ManufacturingOrder,
} from '../content/manufacturing';
import type { CampBuildingId, CampResource } from '../content/settlement';
import {
  campStock,
  workshopSpeed,
  queueOrder,
  manufacturingCrew,
  productAvailable,
  manufacturingPreview,
  startManufacturing,
} from '../engine/settlement';

export const materialName = (id: string) =>
  id === 'computingPower'
    ? 'Computing Power'
    : id === 'electricalPower'
      ? 'Electrical Power'
      : id === 'mechanicalPower'
        ? 'Mechanical Power'
        : id === 'parts'
          ? 'Machine Parts'
          : id.charAt(0).toUpperCase() + id.slice(1);
export const isProduct = (key: CampResource): key is Product =>
  products.some((id) => id === key);

export function ManufacturingPanel({
  camp,
  update,
  setup,
  fulfillment,
  onResearch,
  chosen,
  setChosen,
}: {
  camp: HumanCamp;
  update: (change: (camp: HumanCamp) => HumanCamp) => void;
  setup: (id: CampBuildingId) => ReactNode;
  fulfillment: number;
  onResearch: () => void;
  chosen: Product;
  setChosen: (id: Product) => void;
}) {
  const [fill, setFill] = useState(false);

  const [batches, setBatches] = useState<ManufacturingOrder['batches']>(1);
  const available = products.filter((id) => productAvailable(camp, id));

  const product = available.includes(chosen) ? chosen : available[0];
  if (!product) return null;
  const job = laneJob(camp, product);
  const sector = sectorFor(product);
  const orders = activeOrders(camp);
  const recipe = recipes[product];
  const plain = manufacturingPreview(camp, product, batches, false);
  const powered = manufacturingPreview(camp, product, batches, true);
  const paid =
    job && orderTerms(job.product, job.batches, job.powered, job.robotic);
  const hands = manufacturingCrew(camp, job);
  const speed = workshopSpeed(
    camp,
    job?.batches ?? batches,
    undefined,
    job?.product ?? product,
  );
  const eta = (work: number, crew: number) =>
    crew && fulfillment
      ? ' · ' + Math.ceil(work / (crew * fulfillment * speed)) + 's'
      : '';
  const showPower =
    recipe.power > 0 &&
    (camp.discoveries['human.steam_engine'] ||
      campStock(camp, 'mechanicalPower') > 0);
  return (
    <section aria-label="Manufacturing" className="manufacturing">
      <h3 tabIndex={-1} id="job-Manufacturing">
        Manufacturing
      </h3>
      {camp.parallel && (
        <div className="firing-actions" aria-label="Running lines">
          {orders.map((j) => {
            const crew = manufacturingCrew(camp, j);
            return (
              <button
                key={j.product}
                aria-pressed={j.product === product}
                onClick={() => setChosen(j.product)}
              >
                {camp.manufacturing === j ? 'shared' : lane(camp, j.product)} ·{' '}
                {recipes[j.product].name} ·{' '}
                {!j.workLeft
                  ? 'Full'
                  : !crew || !fulfillment
                    ? 'Paused'
                    : crew +
                      (j.robotic ? ' robots' : ' crew') +
                      ' · ' +
                      Math.ceil(
                        j.workLeft /
                          (crew *
                            fulfillment *
                            workshopSpeed(
                              camp,
                              j.batches,
                              undefined,
                              j.product,
                            )),
                      ) +
                      's'}
              </button>
            );
          })}
        </div>
      )}
      {speed > 1 && (
        <p className="hint">
          Workshop ×{Number(speed.toFixed(2))} · at current power
        </p>
      )}
      {recipe.inputs.charcoal &&
        campStock(camp, 'charcoal') < recipe.inputs.charcoal * batches && (
          <p className="hint">
            Burn Wood in a Char Kiln
            {camp.buildings['human.trading_post']
              ? ' or ship Charcoal from Kiln Woods'
              : ''}
            .
          </p>
        )}
      {job && paid && (
        <>
          <p>
            <strong>
              {paid.output} {recipes[job.product].name}
            </strong>{' '}
            ·{' '}
            {job.workLeft === 0
              ? 'Ready · make room in storage'
              : !hands
                ? job.robotic
                  ? 'Paused · free a control room'
                  : 'Paused · free a worker'
                : !fulfillment
                  ? 'Paused · restore food'
                  : hands +
                    (job.robotic ? ' robotic' : ' tending') +
                    eta(job.workLeft, hands)}
          </p>
          <p className="hint">
            Paid{' '}
            {paid.cost
              .map(([key, n]) => n + ' ' + materialName(key))
              .join(' · ')}
          </p>
        </>
      )}
      {camp.discoveries['human.production_planning'] && (
        <ArtisanGuild
          update={update}
          key={JSON.stringify(camp.objective)}
          camp={camp}
          inspect={(p, b) => {
            setChosen(p);
            setBatches(b);
            setFill(false);
          }}
        />
      )}
      <WorkshopList camp={camp} update={update} />
      <>
        <div className="firing-actions">
          {available.map((id) => (
            <button
              key={id}
              aria-pressed={id === product}
              onClick={() => setChosen(id)}
            >
              {recipes[id].name}
            </button>
          ))}
        </div>
        {campBuildingAvailable(camp, site(sector)) && (
          <>
            <p className="hint">
              {lane(camp, product) === 'shared'
                ? 'Split from workshop'
                : sector + ' line'}{' '}
              · {sectors[sector].map((p) => recipes[p].name).join(', ')} · +15%
              speed per site
            </p>
            {setup(site(sector))}
            {camp.parallel && (
              <p className="hint">
                Lines share workers, control rooms and grid power. Queue order
                applies per line.
              </p>
            )}
          </>
        )}
        {!camp.buildings[recipe.facility] ? (
          setup(recipe.facility)
        ) : (
          <>
            <div className="firing-actions">
              <label>
                Batch{' '}
                <select
                  aria-label="Manufacturing batch"
                  value={batches}
                  onChange={(e) =>
                    setBatches(
                      Number(e.target.value) as ManufacturingOrder['batches'],
                    )
                  }
                >
                  {[1, 5, 25].map((n) => (
                    <option key={n} value={n}>
                      {n}×
                    </option>
                  ))}
                </select>
              </label>
              {plain.cost.map(([key, n]) => (
                <span
                  key={key}
                  className={campStock(camp, key) < n ? 'cannot' : 'cost-ready'}
                >
                  {n} {materialName(key)}{' '}
                  <small>({Math.floor(campStock(camp, key))} held)</small>
                </span>
              ))}
              <strong>
                → {plain.output} {recipe.name}
              </strong>
            </div>
            <div className="firing-actions order-actions">
              {!job && (
                <>
                  <button
                    disabled={!!plain.reason}
                    onClick={() =>
                      update((c) =>
                        startManufacturing(c, product, batches, false),
                      )
                    }
                  >
                    Make {plain.output} {recipe.name}
                    {eta(plain.work, plain.crew)}
                  </button>
                  {showPower && (
                    <button
                      disabled={!!powered.reason}
                      onClick={() =>
                        update((c) =>
                          startManufacturing(c, product, batches, true),
                        )
                      }
                    >
                      Use {powered.power} Mechanical Power
                      {eta(powered.work, powered.crew)}
                    </button>
                  )}
                </>
              )}
              {[false, ...(showPower ? [true] : [])].map((usePower) => (
                <button
                  key={String(usePower)}
                  disabled={(camp.workshop?.queue.length ?? 0) >= queueLimit}
                  onClick={() =>
                    update((c) =>
                      queueOrder(
                        c,
                        { product, batches, powered: usePower },
                        fill,
                      ),
                    )
                  }
                >
                  {fill
                    ? 'Queue ' +
                      (queueLimit - (camp.workshop?.queue.length ?? 0)) +
                      ' × '
                    : 'Queue '}
                  {plain.output} {recipe.name}
                  {usePower ? ' · ' + powered.power + ' power' : ''}
                </button>
              ))}
            </div>
            <label className="fill-queue">
              <input
                type="checkbox"
                checked={fill}
                onChange={(e) => setFill(e.target.checked)}
              />{' '}
              Fill queue · pay per start
            </label>
            <p className="hint">
              {job
                ? ''
                : plain.reason ||
                  plain.crew +
                    ' assigned ' +
                    (plain.crew === 1 ? 'worker' : 'workers')}
              {!job && showPower && !plain.reason && powered.reason
                ? ' · ' + powered.reason
                : ''}
            </p>
          </>
        )}
      </>
      {camp.discoveries['human.production_planning'] &&
        !!camp.buildings[recipe.facility] && (
          <StockControls
            key={product}
            camp={camp}
            update={update}
            product={product}
          />
        )}
      {!job && batches > 1 && !!camp.buildings[recipe.facility] && (
        <p className="hint">
          Shared setup ·{' '}
          {Math.round(100 * (1 - plain.work / (recipe.work * batches)))}% less
          work{showPower ? ' and power' : ''}
        </p>
      )}
      {product === 'parts' && !camp.discoveries['human.precision_gauges'] ? (
        (camp.produced.parts ?? 0) >= 4 ? (
          <button className="facility-link" onClick={onResearch}>
            Research Precision Gauges →
          </button>
        ) : (
          <p className="hint">Finish a batch to reveal Precision Gauges.</p>
        )
      ) : (
        <p className="hint">{recipe.use}</p>
      )}
      {product === 'designs' &&
        camp.discoveries['human.digital_archiving'] &&
        setup('human.data_archive')}
      {product === 'designs' &&
        camp.discoveries['human.programmable_control'] &&
        setup('human.control_room')}
      {product === 'processors' &&
        camp.discoveries['human.computer_aided_design'] &&
        setup('human.design_studio')}
      {product === 'processors' &&
        camp.discoveries['human.parallel_computing'] &&
        setup('human.server_rack')}
      {product === 'circuits' &&
        camp.discoveries['human.stored_program'] &&
        setup('human.computer_centre')}
      {product === 'relays' &&
        camp.discoveries['human.printed_circuits'] &&
        setup('human.electronics_works')}
      {product === 'relays' &&
        camp.discoveries['human.telegraphy'] &&
        setup('human.telegraph_office')}
      {product === 'briquettes' && setup('human.aux_generator')}
      {product === 'bearings' &&
        camp.discoveries['human.factory_system'] &&
        setup('human.factory')}
      {product === 'rails' &&
        camp.discoveries['human.railways'] &&
        setup('human.rail_station')}
      {product === 'motors' && (
        <div className="firing-actions">
          {setup('human.motor_hall')}
          {camp.discoveries['human.refrigeration'] && setup('human.cold_store')}
          {camp.discoveries['human.mass_production'] &&
            setup('human.assembly_line')}
        </div>
      )}
      {product === 'instruments' &&
        camp.discoveries['human.experimentation'] && (
          <div className="firing-actions">
            {setup('human.laboratory')}
            {setup('human.calibration_bench')}
          </div>
        )}
      {product === 'paper' && !!camp.buildings['human.paper_mill'] && (
        <div className="firing-actions">
          {setup('human.school')}
          {camp.discoveries['human.printing'] && setup('human.printing_press')}
        </div>
      )}
      {product === 'books' && camp.discoveries['human.higher_learning'] && (
        <div className="firing-actions">
          {setup('human.university')}
          {camp.discoveries['human.peer_review'] && setup('human.society')}
        </div>
      )}
      {(product === 'parts' || product === 'lumber') &&
        camp.discoveries['human.precision_gauges'] &&
        campStock(camp, 'parts') >= 4 && (
          <div className="firing-actions">
            {setup('human.tool_factory')}
            {product === 'parts' && setup('human.instrument_works')}
          </div>
        )}
    </section>
  );
}
