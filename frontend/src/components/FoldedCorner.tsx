import React from 'react';

interface Props {
  size?: number;
  className?: string;
}

export default function FoldedCorner({ size = 100, className = "" }: Props) {
  return (
    <div 
      className={`absolute bottom-0 right-0 pointer-events-none group transition-all duration-500 hover:scale-105 origin-bottom-right ${className}`}
      style={{ width: size, height: size, zIndex: 10 }}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full overflow-visible"
      >
        <defs>
          {/* Gradient for the "underside" of the paper fold */}
          <linearGradient id="foldFace" x1="1" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#d1c150" />
            <stop offset="20%" stopColor="#e8d96a" />
            <stop offset="50%" stopColor="#f5ee9a" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          
          {/* Internal shadow on the fold for depth */}
          <linearGradient id="creaseShadow" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(0,0,0,0.15)" />
            <stop offset="40%" stopColor="rgba(0,0,0,0)" />
          </linearGradient>
        </defs>

        {/* The shadow cast onto the background underneath the hole */}
        <path
          d="M 100 100 L 0 100 C 20 80 80 20 100 0 Z"
          fill="rgba(0,0,0,0.1)"
          filter="blur(6px)"
          transform="translate(-4, -4)"
        />

        {/* The Folded Flap (The paper that was in the corner) */}
        <path
          d="M 100 100 
             L 0 100 
             C 15 85 45 65 100 0 
             L 100 100 
             Z"
          fill="url(#foldFace)"
          className="transition-all duration-500 group-hover:translate-x-[-3px] group-hover:translate-y-[-3px]"
          style={{ filter: 'drop-shadow(-4px -4px 8px rgba(0,0,0,0.2))' }}
        />

        {/* Crease line shadow */}
        <path
          d="M 0 100 C 15 85 45 65 100 0"
          fill="none"
          stroke="url(#creaseShadow)"
          strokeWidth="3"
        />
        
        {/* Subtle highlight on the curve */}
        <path
          d="M 0 100 C 15 85 45 65 100 0"
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
