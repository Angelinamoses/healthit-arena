export type ChallengeDifficulty = "Easy" | "Medium" | "Hard";

export type Challenge = {
  id: number;
  slug: string;
  title: string;
  category: string;
  difficulty: ChallengeDifficulty;
  description: string;
  points: number;
};
