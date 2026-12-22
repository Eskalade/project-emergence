# R9 · Information age

Owner brief under [R9](CIVILISATION_REVIEW.md). Connect telegraphy, electronics, computing, design automation and conditional workshop rules. Preserve manual authority, saves and paid orders. Test costs, guards, competing labour, connected progression, pacing and compact browser controls. Update handoff and merge after CI. No deployment, aerospace or change to learning policy adoption.

## Playing the branch

After Precision Gauges and Power Plant, build Instrument Works and research Electric Telegraph. Turn Iron and Machine Parts into Relays. A Telegraph Office improves new departures on both lanes by 25% speed per office. Existing cargo keeps the booked duration. Relay Logic adds a floor to each workshop target. Try protecting Electrical Power first.

Printed Circuits brings Electronics Works. Combine Relays and Instruments there, then spend Circuits on Computer Centres or turn them into Processors at a Semiconductor Fab. Stored Programs opens Computer Centres (+50 compute storage and one Study slot each). Parallel Computing opens Server Racks. Each running Fab can support one rack for another 0.5 Computing Power per second. Losing power also loses that bonus.

Computer-Aided Design opens Design Studios. Spend 60 Knowledge, 20 Computing Power and two Paper for four Designs. Programmable Control opens Control Rooms. Select a product in Industry → Manufacturing → Auto and tick Robotic. Each batch pays one Design and four Electrical Power in addition to recipe inputs. A Design represents preparation and checking for that run. Numerical Control doubles robotic throughput for Parts, Bearings and Motors. Digital Archiving adds Data Archives for +200 Knowledge and +20 Designs storage each. All seven buildings repeat with the existing cost growth.

## Rules and safeguards

- A protected floor applies to this target at the moment of payment. Other targets and ongoing grid consumption may still spend the stock. A five-batch order falls back to one if needed. The separate input reserve keeps another batch affordable.
- A newly set robotic rule gets first consideration after paid jobs and the manual queue. Blocked rules yield. A started rule rotates to the back. Machines use one slot per room, limited by the facility, and leave labour available. The shared workshop, food requirement and optional grid services still apply.
- Designs themselves require labour. No automatic construction, research, assignment or trade. Existing paid orders and targets omit the optional fields and retain their old behaviour. Campaign validation checks guard keys, positive integer thresholds and robotic eligibility. No offline accrual.

## Scripted playtests and provisional balance

The route in manufacturingRoute.test.ts purchases from the first cell. R8 ends at settlement second 2,622. The ten discoveries and seven buildings take another 478 seconds on this route. Initially the first guarded Parts order waited 91 seconds behind routine targets. Trying a newly edited machine target first reduced the observed wait to one second. The route now checks for a start within 15 seconds under those conditions.

In information.test.ts, one minute with no spare workers yields zero manual-target Relays or 30 robotic Relays for five Designs and 20 Electrical Power. Protecting 20 of the initial 24 power yields six Relays. A five-minute isolated comparison starts at 180 Knowledge with no new research. Unrestricted production ends at 12 Designs and zero Knowledge. A floor of 100 ends at four Designs and 120 Knowledge. These are controlled scenarios, not forecasts of player completion time.

Watch whether people understand per-target floors and find the first machine useful. The main longer-term risk is the single workshop competing with its own Design supply. Test with human players before expanding automation. Aerospace remains a proposal.
