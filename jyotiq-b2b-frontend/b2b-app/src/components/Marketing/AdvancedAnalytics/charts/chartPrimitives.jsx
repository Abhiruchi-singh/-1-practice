import React from 'react';
import { CartesianGrid, Legend, XAxis, YAxis } from 'recharts';
import { AXIS_TICK, CHART_COLORS, LEGEND_STYLE } from './chartTheme.js';

export function ChartGrid({ horizontal = true, vertical = false }) {
  return (
    <CartesianGrid
      stroke={CHART_COLORS.grid}
      strokeDasharray="4 4"
      horizontal={horizontal}
      vertical={vertical}
    />
  );
}

export function ChartXAxis(props) {
  return <XAxis tickLine={false} axisLine={false} tick={AXIS_TICK} dy={6} {...props} />;
}

export function ChartYAxis(props) {
  return <YAxis tickLine={false} axisLine={false} tick={AXIS_TICK} dx={-4} {...props} />;
}

export function ChartLegend(props) {
  return (
    <Legend
      wrapperStyle={LEGEND_STYLE}
      iconType="circle"
      iconSize={8}
      formatter={(value) => (
        <span style={{ color: CHART_COLORS.label, fontSize: 11, fontWeight: 500 }}>
          {value}
        </span>
      )}
      {...props}
    />
  );
}
