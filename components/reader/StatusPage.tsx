import React from 'react';
import { Mascot } from '../brand/Mascot';

/** Full-screen state (404, error): the mascot above a short message and the ways out. */
export const StatusPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-center text-body">
    <Mascot className="mb-8" />
    {children}
  </main>
);
