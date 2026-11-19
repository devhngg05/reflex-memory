"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect } from "react";
import type { ReactNode } from "react";

type Props = { children: ReactNode; className?: string };

export function FadeInStagger(props: Props) {
  const reduce = useReducedMotion();
  return <motion.div {...props} initial={reduce ? false : "hidden"} animate="visible" variants={{ visible: { transition: { staggerChildren: reduce ? 0 : 0.055 } } }} />;
}

export function FadeInItem(props: Props) {
  return <motion.div {...props} variants={{ hidden: { opacity: 0, y: 5 }, visible: { opacity: 1, y: 0 } }} />;
}

export function InteractiveCard(props: Props) {
  const reduce = useReducedMotion();
  return <motion.div {...props} whileHover={reduce ? undefined : { y: -3, boxShadow: "0 0 0 1px #ea580c55" }} whileTap={reduce ? undefined : { scale: 0.985 }} transition={{ type: "spring", stiffness: 350, damping: 30 }} />;
}

export function AnimatedCounter({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const count = useMotionValue(0);
  const display = useTransform(count, n => String(Math.round(n)));
  useEffect(() => {
    const control = animate(count, value, { duration: reduce ? 0 : 0.55 });
    return () => control.stop();
  }, [count, reduce, value]);
  return <motion.span>{display}</motion.span>;
}