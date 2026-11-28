/**
 * @react-three/fiber (latest stable, 9.8.x) still constructs `THREE.Clock`, which Three.js
 * has deprecated. The warning is harmless and comes from the dependency, not from game code,
 * so we drop just that one message. Remove this once r3f ships a release that uses THREE.Timer.
 */
if (typeof window !== "undefined") {
  const w = window as unknown as { __srWarnPatched?: boolean };
  if (!w.__srWarnPatched) {
    w.__srWarnPatched = true;
    const original = console.warn.bind(console);
    console.warn = (...args: unknown[]) => {
      if (typeof args[0] === "string" && args[0].includes("THREE.Clock: This module has been deprecated")) return;
      original(...args);
    };
  }
}

export {};
