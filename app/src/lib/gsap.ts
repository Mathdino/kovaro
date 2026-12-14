"use client";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/* Curvas e tempos curtos para interface (ease-out forte, nada passa de ~0,6 s na navegação). */
gsap.defaults({ ease: "power3.out", duration: 0.45 });

export const REDUCED = "(prefers-reduced-motion: reduce)";
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, useGSAP };
