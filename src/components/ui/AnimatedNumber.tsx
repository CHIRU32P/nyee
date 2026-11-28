"use client";

import React, { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";

export interface AnimatedNumberProps {
  value: number;
  formatter?: (val: number) => string;
  className?: string;
}

export function AnimatedNumber({
  value,
  formatter = (v) => Math.round(v).toLocaleString("en-IN"),
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    if (from === value) return;
    const controls = animate(from, value, {
      duration: 0.35,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
      onComplete: () => {
        prevRef.current = value;
        setDisplay(value);
      },
    });
    return () => {
      controls.stop();
      prevRef.current = value;
    };
  }, [value]);

  return <span className={className}>{formatter(display)}</span>;
}
