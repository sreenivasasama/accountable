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

const stageColors = (stage: Stage) => ({
  fill: `var(--stage-${stage})`,
  ink: `var(--stage-${stage}-text)`,
});

export const STAGE_COLORS = Object.fromEntries(STAGES.map((s) => [s, stageColors(s)])) as Record<
  Stage,
  ReturnType<typeof stageColors>
>;

export const isClosed = (stage: Stage) => stage === "won" || stage === "lost";
export const label = (word: string) => word[0].toUpperCase() + word.slice(1);
