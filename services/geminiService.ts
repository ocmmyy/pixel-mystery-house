import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { GameState, GameUpdateResponse } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const gameMasterPrompt = (gameState: GameState, command: string) => `
You are the game master for 'Pixel Noir Manor', a text-based mystery adventure game set in the 1940s. The player is a detective trying to solve the murder of the wealthy Lord Ashworth at his isolated manor.

**Game Rules:**
1. Maintain a consistent game state. Only update the state based on the user's actions.
2. The world is interactive. The player can use commands like 'go forward', 'turn left', 'look at [object]', 'take [item]', 'use [item] on [object]', 'inventory', and 'talk to [character]'.
3. The core mystery involves finding clues, interviewing suspects, and eventually accusing the murderer. There are 5 suspects: The Butler (Jeeves), The Widow (Lady Beatrice), The Business Rival (Silas Blackwood), The Prodigal Son (Alastair Ashworth), and The Maid (Eliza).
4. Descriptions should be atmospheric, in a noir style.
5. If the user's command is invalid or makes no sense, tell them so in-character within the 'message' field of the game state. Do not crash.
6. The game ends when the player correctly accuses the murderer or accuses the wrong person. A successful accusation requires specific proof (clues).
7. Navigation: 'go forward' moves to a new room if possible. 'go back' returns to the previous room. 'turn left' and 'turn right' change the player's orientation in the current room, revealing different points of interest.

**Current Game State:**
${JSON.stringify(gameState, null, 2)}

**Player's Command:**
"${command}"

**Your Task:**
Based on the current state and the player's command, determine the outcome. Respond ONLY with a valid JSON object matching the schema below. Do not add any extra text, explanations, or markdown formatting.

`;

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        description: {
            type: Type.STRING,
            description: "A noir-style description of the new scene, the result of the player's action, and any new information discovered."
        },
        imagePrompt: {
            type: Type.STRING,
            description: "A detailed, descriptive prompt for an image generator. Describe the current scene from the player's point of view. Style must be: 3D pixel art, voxel art, retro video game, mystery, dark, noir, cinematic lighting, dramatic shadows."
        },
        updatedGameState: {
            type: Type.OBJECT,
            properties: {
                currentLocation: { type: Type.STRING },
                inventory: { type: Type.ARRAY, items: { type: Type.STRING } },
                clues: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            key: { type: Type.STRING, description: "Identifier for the clue, e.g., 'muddy_footprint'." },
                            value: { type: Type.STRING, description: "Description of the clue." }
                        },
                        required: ["key", "value"]
                    }
                },
                history: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            command: { type: Type.STRING },
                            description: { type: Type.STRING }
                        },
                        required: ["command", "description"]
                    }
                },
                gameOver: { type: Type.BOOLEAN },
                gameWon: { type: Type.BOOLEAN },
                turn: { type: Type.INTEGER },
                message: { type: Type.STRING, nullable: true }
            },
            required: ["currentLocation", "inventory", "clues", "history", "gameOver", "gameWon", "turn"]
        }
    },
    required: ["description", "imagePrompt", "updatedGameState"]
};


export async function getGameUpdate(gameState: GameState, command: string): Promise<GameUpdateResponse> {
    const prompt = gameMasterPrompt(gameState, command);
    const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
        },
    });

    const text = response.text.trim();
    return JSON.parse(text) as GameUpdateResponse;
}

export async function generateImage(prompt: string): Promise<string> {
    const fullPrompt = `${prompt}, 3D pixel art, voxel art, retro video game style, cinematic lighting, moody, detailed`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: fullPrompt }] },
        config: {
            responseModalities: [Modality.IMAGE],
        },
    });

    const firstPart = response.candidates?.[0]?.content?.parts?.[0];
    if (firstPart && firstPart.inlineData) {
        // FIX: Corrected typo from 'firstpart' to 'firstPart'.
        return `data:${firstPart.inlineData.mimeType};base64,${firstPart.inlineData.data}`;
    }
    throw new Error("Image generation failed");
}