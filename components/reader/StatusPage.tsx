import React from 'react';
import { Mascot, type MascotMood } from '../brand/Mascot';
import { WindLines } from '../brand/WindLines';

/** Full-screen state (404, error): Sáo in the wind above a short message and the ways out. */
export const StatusPage: React.FC<{ mood: MascotMood; children: React.ReactNode }> = ({ mood, children }) => (
  <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-4 py-12 text-center text-body">
    <div className="absolute inset-x-0 top-[16%] h-56">
      <WindLines />
    </div>
    <Mascot interactive mood={mood} size={168} className="relative mb-8" />
    <div className="relative flex flex-col items-center">{children}</div>
  </main>
);
