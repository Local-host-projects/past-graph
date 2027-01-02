/** Shape of an animated story authored for the bundled story engine. */
export type StoryChoice = {
  label: string;
  correct?: boolean;
  goto: string;
  why: string;
};

export type StoryAction = Record<string, unknown>;

export type StoryNode = {
  scene: string;
  title?: string;
  say?: string;
  ask?: string;
  next?: string;
  rewind?: boolean;
  end?: boolean | { formula?: string; sub?: string };
  choices?: StoryChoice[];
  do?: StoryAction[];
};

export type StoryScene = {
  env: string;
  place?: Array<Record<string, unknown>>;
  actors?: Array<Record<string, unknown>>;
  shot?: Record<string, unknown>;
};

export type Story = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  start: string;
  scenes: Record<string, StoryScene>;
  nodes: Record<string, StoryNode>;
};

export type StoryFeedResult = {
  score: number;
  log: string;
};
