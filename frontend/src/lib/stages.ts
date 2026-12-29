export const STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];

export const STATUSES = ["lead", "qualified", "customer"] as const;
export type Status = (typeof STATUSES)[number];

export const PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

export const STAGE_COLORS: Record<Stage, { fill: string; ink: string }> = {
  new: { fill: "#06d6a0", ink: "#073b4c" },
  qualified: { fill: "#ffc145", ink: "#073b4c" },
  proposal: { fill: "#f78c6b", ink: "#073b4c" },
  negotiation: { fill: "#0b6e8f", ink: "#ffffff" },
  won: { fill: "#073b4c", ink: "#ffffff" },
  lost: { fill: "#cdd8db", ink: "#073b4c" },
};

export const isClosed = (stage: Stage) => stage === "won" || stage === "lost";
export const label = (word: string) => word[0].toUpperCase() + word.slice(1);
