export interface GameState {
  currentLocation: string;
  inventory: string[];
  clues: { key: string; value: string }[];
  history: { command: string; description: string }[];
  gameOver: boolean;
  gameWon: boolean;
  turn: number;
  message: string | null;
}

export interface GameUpdateResponse {
  description: string;
  imagePrompt: string;
  updatedGameState: GameState;
}