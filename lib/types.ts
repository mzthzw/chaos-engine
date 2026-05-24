export type Mode = "arena" | "interrogation";

export type MutationType =
  | "THE INVERSION"
  | "DEAD ASSUMPTION"
  | "HISTORICAL LENS"
  | "THE ALIEN"
  | "BROKE USER"
  | "THE SKEPTIC";

export type MutationColor =
  | "terracotta"
  | "clay"
  | "gold"
  | "moss"
  | "sage"
  | "stone";

export type MutationStatus =
  | "UNDEFENDED"
  | "DEFENDING"
  | "DEFENDED"
  | "CONCEDED";

export interface MutationDefinition {
  type: MutationType;
  color: MutationColor;
  hex: string;
  tagline: string;
  systemPrompt: (input: string, mutation: GeneratedMutation) => string;
}

export interface GeneratedMutation {
  type: MutationType;
  challenge: string;
  argument: string;
  question: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface Defense {
  mutationIndex: number;
  messages: ChatMessage[];
  status: MutationStatus;
  integrity: number;
}

export interface PersonaDefinition {
  name: string;
  tagline: string;
  systemPrompt: (input: string, personaIndex: number, total: number) => string;
}

export interface PersonaExchange {
  personaIndex: number;
  messages: ChatMessage[];
  integrity?: number;
}

export interface ArenaContext {
  mutationType: MutationType;
  challenge: string;
  argument: string;
}

export interface InterrogationContext {
  personaIndex: number;
  totalPersonas: number;
}

export type ChatRequestBody =
  | {
      mode: "arena";
      originalInput: string;
      context: ArenaContext;
      messages: ChatMessage[];
    }
  | {
      mode: "interrogation";
      originalInput: string;
      context: InterrogationContext;
      messages: ChatMessage[];
    };

export interface ReportRequestBody {
  mode: Mode;
  originalInput: string;
  exchanges: {
    label: string;
    messages: ChatMessage[];
  }[];
}

export interface Choice {
  label: string;
  body: string;
}

export interface ChoicesResponse {
  choices: Choice[];
}

export type ChoicesRequestBody = ChatRequestBody;
