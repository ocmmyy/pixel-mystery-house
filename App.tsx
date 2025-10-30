import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { GameState } from './types';
import { getGameUpdate, generateImage } from './services/geminiService';
import Typewriter from './components/Typewriter';
import CommandList from './components/CommandList';

const INITIAL_GAME_STATE: GameState = {
  currentLocation: "Game Start",
  inventory: [],
  clues: [],
  history: [],
  gameOver: false,
  gameWon: false,
  turn: 0,
  message: null
};

const Loader: React.FC<{ message: string }> = ({ message }) => (
  <div className="absolute inset-0 bg-black bg-opacity-80 flex flex-col items-center justify-center z-50">
    <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-teal-500"></div>
    <p className="text-teal-400 text-2xl mt-4 tracking-widest">{message}</p>
  </div>
);


const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);
  const [currentDescription, setCurrentDescription] = useState<string>("Welcome to Pixel Noir Manor. Type 'start' to begin your investigation.");
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [userInput, setUserInput] = useState<string>('');
  const textDisplayRef = useRef<HTMLDivElement>(null);

  const handleCommand = useCallback(async (command: string) => {
    if (!command.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setUserInput('');

    try {
      setLoadingMessage('The plot thickens...');
      const response = await getGameUpdate(gameState, command);
      
      setLoadingMessage('Rendering the scene...');
      const imageUrl = await generateImage(response.imagePrompt);

      setGameState(response.updatedGameState);
      setCurrentDescription(response.description);
      setCurrentImage(imageUrl);
    } catch (err) {
      console.error(err);
      setError("An unexpected twist occurred. The connection to the other side was lost. Please try again.");
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [gameState, isLoading]);

  useEffect(() => {
    if (textDisplayRef.current) {
      textDisplayRef.current.scrollTop = textDisplayRef.current.scrollHeight;
    }
  }, [currentDescription]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleCommand(userInput);
  };

  const navCommands = ["go forward", "go back", "turn left", "turn right"];

  return (
    <div className="min-h-screen bg-gray-900 text-teal-200 font-vt323 p-4 lg:p-6 flex flex-col">
      <header className="text-center mb-4">
        <h1 className="text-5xl lg:text-7xl text-teal-400 tracking-widest animate-pulse">Pixel Noir Manor</h1>
        <p className="text-xl text-gray-400">The murder of Lord Ashworth</p>
      </header>
      
      <main className="flex-grow grid grid-cols-1 lg:grid-cols-5 gap-6 h-[calc(100vh-150px)]">
        {/* Image Panel */}
        <div className="lg:col-span-3 relative bg-black rounded-lg border-2 border-teal-500/50 overflow-hidden shadow-2xl shadow-teal-500/20 flex items-center justify-center">
          {isLoading && !currentImage && <Loader message={loadingMessage} />}
          {currentImage ? (
            <img src={currentImage} alt="Current Scene" className="object-cover w-full h-full" />
          ) : (
            <div className="text-gray-600 text-3xl">Your story awaits...</div>
          )}
          {isLoading && currentImage && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
              <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-teal-400"></div>
            </div>
          )}
        </div>

        {/* Game Info Panel */}
        <div className="lg:col-span-2 flex flex-col bg-gray-800/30 p-4 rounded-lg border border-gray-700 h-full">
          <div ref={textDisplayRef} className="text-display flex-grow overflow-y-auto pr-2 mb-4 text-2xl leading-relaxed text-gray-200 min-h-[150px]">
            <Typewriter text={currentDescription} speed={20} />
            {gameState.message && <p className="text-yellow-400 mt-2 text-2xl animate-pulse">-- {gameState.message} --</p>}
            {error && <p className="text-red-500 mt-2 text-2xl">!! {error} !!</p>}
             {(gameState.gameOver || gameState.gameWon) && (
                <div className="mt-4 p-4 border-2 border-yellow-400 bg-yellow-900/50 rounded">
                    <h2 className="text-3xl text-yellow-300">
                        {gameState.gameWon ? "CASE CLOSED" : "GAME OVER"}
                    </h2>
                    <p className="text-yellow-200 text-xl">{currentDescription}</p>
                </div>
            )}
          </div>
          
          <CommandList />

          {/* Navigation and Input */}
          <div className="mt-auto pt-4">
            <div className="grid grid-cols-2 gap-2 mb-4">
              {navCommands.map(cmd => (
                <button
                  key={cmd}
                  onClick={() => handleCommand(cmd)}
                  disabled={isLoading || gameState.gameOver}
                  className="p-3 bg-teal-800 hover:bg-teal-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-xl uppercase tracking-widest rounded transition-colors duration-200"
                >
                  {cmd.split(' ')[1]}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit}>
              <div className="flex">
                <span className="text-3xl text-teal-400 mr-2">{'>'}</span>
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  disabled={isLoading || gameState.gameOver}
                  className="w-full bg-transparent border-b-2 border-teal-500/50 focus:border-teal-400 focus:outline-none text-2xl text-white placeholder-gray-500"
                  placeholder="What do you do?"
                  autoComplete="off"
                />
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;