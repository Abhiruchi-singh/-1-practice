import React from 'react';
import { Outlet } from 'react-router-dom';

export default function CtwaLayout() {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <Outlet />
    </div>
  );
}
