import type { Evaluation } from '../engine/learning';

export function trialReasons(failures: string[]) {
  const readable = new Set<string>();
  for (const failure of failures) {
    if (failure.startsWith('Objective gain'))
      readable.add(
        'No clear enough advantage: the score must improve by at least 5% over both fixed and established control.',
      );
    else if (failure.startsWith('Fewer surveys'))
      readable.add(
        'It missed field surveys that the comparison policy completed.',
      );
    else if (failure.startsWith('Insight regression'))
      readable.add('It gives up too much insight for this setup.');
    else if (failure.startsWith('Excess interruptions'))
      readable.add('It pauses for expedition supplies too often.');
    else if (failure.startsWith('Excess switching'))
      readable.add(
        'It changes jobs too often to replace the current approach.',
      );
    else if (failure.startsWith('Paired objective'))
      readable.add(
        'Some matching trial conditions were much worse than the comparison policy.',
      );
    else if (failure === 'Colony ends below protected supply floors')
      readable.add(
        'Colony upkeep exhausted protected supplies. Add production, reduce demand or build a larger buffer before another trial.',
      );
    else readable.add(failure);
  }
  return [...readable];
}
export function insightComparison(report: Evaluation) {
  const candidate = report.means.learned.insight,
    baseline = report.means.survey.insight;
  if (baseline <= 0)
    return `${candidate.toFixed(1)} team insight versus ${baseline.toFixed(1)} with fixed control.`;
  const change = 100 * (candidate / baseline - 1);
  return `${Math.abs(change).toFixed(1)}% ${change >= 0 ? 'more' : 'less'} team insight than fixed control in these matching trials.`;
}
