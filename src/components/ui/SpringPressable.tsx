"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

export type SpringPressableElement =
  | "div"
  | "button"
  | "span"
  | "a"
  | "tr"
  | "li"
  | "section"
  | "article";

export interface SpringPressableProps {
  as?: SpringPressableElement;
  className?: string;
  children?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLElement>;
  disabled?: boolean;
  scaleOnTap?: number;
  scaleOnHover?: number;
  type?: "button" | "submit" | "reset";
  href?: string;
  title?: string;
  role?: string;
  tabIndex?: number;
  "aria-label"?: string;
  "aria-current"?: React.AriaAttributes["aria-current"];
}

export const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 500,
  damping: 30,
  mass: 0.8,
};

const MOTION_COMPONENTS: Record<
  SpringPressableElement,
  React.ComponentType<HTMLMotionProps<"div">>
> = {
  div: motion.div as React.ComponentType<HTMLMotionProps<"div">>,
  button: motion.button as React.ComponentType<HTMLMotionProps<"div">>,
  span: motion.span as React.ComponentType<HTMLMotionProps<"div">>,
  a: motion.a as React.ComponentType<HTMLMotionProps<"div">>,
  tr: motion.tr as React.ComponentType<HTMLMotionProps<"div">>,
  li: motion.li as React.ComponentType<HTMLMotionProps<"div">>,
  section: motion.section as React.ComponentType<HTMLMotionProps<"div">>,
  article: motion.article as React.ComponentType<HTMLMotionProps<"div">>,
};

export function SpringPressable({
  as = "div",
  className,
  children,
  onClick,
  disabled = false,
  scaleOnTap = 0.955,
  scaleOnHover = 1.015,
  type,
  href,
  title,
  role,
  tabIndex,
  "aria-label": ariaLabel,
  "aria-current": ariaCurrent,
}: SpringPressableProps) {
  const MotionComponent = MOTION_COMPONENTS[as] ?? MOTION_COMPONENTS.div;

  const extraProps: Record<string, unknown> = {};
  if (as === "button") {
    extraProps.type = type ?? "button";
    extraProps.disabled = disabled;
  }
  if (as === "a" && href) {
    extraProps.href = href;
  }

  return (
    <MotionComponent
      whileHover={disabled ? undefined : { scale: scaleOnHover }}
      whileTap={disabled ? undefined : { scale: scaleOnTap }}
      transition={SPRING_TRANSITION}
      onClick={
        disabled
          ? undefined
          : (onClick as React.MouseEventHandler<HTMLDivElement> | undefined)
      }
      title={title}
      role={role}
      tabIndex={tabIndex}
      aria-label={ariaLabel}
      aria-current={ariaCurrent}
      aria-disabled={disabled || undefined}
      className={cn(
        disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
        className
      )}
      {...extraProps}
    >
      {children}
    </MotionComponent>
  );
}
