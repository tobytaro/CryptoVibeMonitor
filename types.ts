
export interface Source {
  uri: string;
  title: string;
}

export interface MarketReport {
  vibeIndex: number;
  label: string;
  drivers: string[];
  snapshot: string;
  sources?: Source[];
  timestamp?: number; // Added for caching
}

export enum SentimentLevel {
  EXTREME_FEAR = '极度恐慌 (Extreme Fear)',
  FEAR = '恐慌 (Fear)',
  NEUTRAL = '中立 (Neutral)',
  GREED = '贪婪 (Greed)',
  EXTREME_GREED = '极度贪婪 (Extreme Greed)',
}

export const getSentimentLabel = (index: number): string => {
  if (index <= 20) return SentimentLevel.EXTREME_FEAR;
  if (index <= 45) return SentimentLevel.FEAR;
  if (index <= 55) return SentimentLevel.NEUTRAL;
  if (index <= 80) return SentimentLevel.GREED;
  return SentimentLevel.EXTREME_GREED;
};

export const getSentimentColor = (index: number): string => {
  if (index <= 20) return '#ef4444'; // red-500
  if (index <= 45) return '#f97316'; // orange-500
  if (index <= 55) return '#eab308'; // yellow-500
  if (index <= 80) return '#22c55e'; // green-500
  return '#10b981'; // emerald-500
};
