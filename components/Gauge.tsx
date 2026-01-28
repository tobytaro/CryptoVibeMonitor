
import React, { useMemo } from 'react';
import { getSentimentColor } from '../types';

interface GaugeProps {
  value: number;
}

const Gauge: React.FC<GaugeProps> = ({ value }) => {
  const color = useMemo(() => getSentimentColor(value), [value]);
  
  // SVG Calculations
  const size = 200;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const halfCircumference = circumference / 2;
  
  // Calculate percentage for a semi-circle (0 to 180 degrees)
  // We want value 0-100 to map to 0-halfCircumference
  const strokeDashoffset = halfCircumference - (value / 100) * halfCircumference;

  return (
    <div className="relative flex flex-col items-center justify-center p-4">
      <svg width={size} height={size / 1.5} viewBox={`0 0 ${size} ${size / 1.5}`} className="overflow-visible">
        {/* Background Arc */}
        <path
          d={`M ${strokeWidth/2} ${size/2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth/2} ${size/2}`}
          fill="none"
          stroke="#1f2937"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        
        {/* Value Arc */}
        <path
          d={`M ${strokeWidth/2} ${size/2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth/2} ${size/2}`}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={halfCircumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s ease' }}
        />
      </svg>
      
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/4 text-center">
        <span className="text-5xl font-bold mono" style={{ color }}>{Math.round(value)}</span>
        <div className="text-gray-400 text-xs font-medium uppercase tracking-widest mt-1">Index</div>
      </div>
    </div>
  );
};

export default Gauge;
