
import React from 'react';

const commands = [
  "look at [thing]",
  "take [item]",
  "use [item] on [thing]",
  "inventory",
  "talk to [person]",
  "accuse [person]",
];

const CommandList: React.FC = () => {
  return (
    <div className="mt-4 p-4 border border-teal-500/30 bg-gray-800/50 rounded-lg">
      <h3 className="text-xl text-teal-400 mb-2 tracking-widest">Commands</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-lg text-gray-300">
        {commands.map((cmd) => (
          <p key={cmd} className="font-mono">{cmd}</p>
        ))}
      </div>
    </div>
  );
};

export default CommandList;
