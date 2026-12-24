import type { HumanCamp } from './campaign';
import { experiment } from './guild';
self.onmessage = (e: MessageEvent<HumanCamp>) =>
  self.postMessage(experiment(e.data));
