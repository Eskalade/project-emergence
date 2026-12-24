# F3 · Industrial specialisation

Compare the existing workshop with six optional lines from the same automation checkpoint through Mars. Charge for construction and keep existing factories, staffing, energy costs and storage constraints. Preserve paid jobs and queue order within each line. Check reloads, objectives and controls at phone and desktop widths. No deployment.

## What to try

Choose a recipe in Industry → Workshop. Follow the line link to City to split a bottleneck. The first site takes any matching paid job, keeps its remaining work and frees the workshop. Every site adds 15 percentage points to that sector's speed multiplier. Repeats scale base costs by 1.6 each and add speed only. The building never makes goods by itself.

| Line        | Discovery           | Recipes                                      |
| ----------- | ------------------- | -------------------------------------------- |
| Timber      | Production Planning | Lumber, Paper, Briquettes                    |
| Metallurgy  | Production Planning | Iron, Steel, Rails                           |
| Precision   | Factory System      | Parts, Bearings, Motors, Instruments, Relays |
| Education   | Higher Learning     | Books, Designs                               |
| Electronics | Printed Circuits    | Circuits, Processors                         |
| Aerospace   | Avionics            | Boosters, Payloads                           |

Relays share Instrument Works. Each facility belongs to one sector. The four unpaid queue entries stay in order within each line. The scheduler tries manual heads first and rotates successful stock targets behind other rules. Each start checks the remaining stocks and any guard again. A waiting head reserves its line only. Other lines can spend resources an unpaid order needs. Stock targets remain opt-in.

One free worker or Control Room per running order before extra slots, in shared then sector order. Calibration Benches form a single pool. The grid industry boost divides across staffed orders. Mechanical and robotic runs retain prepaid costs. A storage-blocked delivery holds its line without occupying crew. Time estimates reflect current staffing and power. Building everything can spread labour thin. Watch the running buttons for pauses.

## Playtest

The unseeded manufacturingRoute test branches from the same post-automation settlement and buys the indicated lines with earned resources. Seconds include construction costs, research and the final 90-second flight. First satellite is launch time.

| Investment  | First satellite | Mars complete |
| ----------- | --------------: | ------------: |
| Shared      |             217 |           715 |
| Timber      |             211 |           689 |
| Metallurgy  |             169 |           609 |
| Precision   |             285 |           617 |
| Education   |             193 |           651 |
| Electronics |             145 |           693 |
| Aerospace   |             214 |           600 |
| All six     |              90 |           364 |

Electronics brings forward telemetry but has little influence on final completion. Precision delays the first launch while helping the longer route. Aerospace saves the most total time among single purchases. All six approach the previous two-bench strategy. These are scripted choices and provisional costs. The test does not establish an optimal strategy or measure enjoyment. Try a player-led run with fewer spare workers before increasing rewards. F4 could give spare capacity competing recurring projects during flights.

## Compatibility and evidence

Existing shared manufacturing and workshop orders need no conversion. The optional parallel map holds paid specialist orders only. Preserve per-order terms, sector membership, line equipment, shared grid limits, Chronicle book completions and forestry labour accounting. F1 counts paid output once across lines. No offline progress.

See src/engine/lines.test.ts, src/engine/manufacturingRoute.test.ts and tests/e2e/lines.spec.ts. The browser path buys Timber while Iron runs, starts Lumber, saves, reloads and collects both. [Phone](../output/lines/workshop-320.png) and [desktop](../output/lines/workshop-1440.png).
