import { useEffect, useState, type ReactNode } from "react";
import { Shell } from "@/components/meridian/shell";
import { persistMeridian, useMeridian } from "@/lib/meridian/store";

export function MeridianProvider({ children }: { children: ReactNode }) {
  const hydrate = useMeridian((s) => s.hydrate);
  const ledger = useMeridian((s) => s.ledger);
  const checks = useMeridian((s) => s.checks);
  const calibration = useMeridian((s) => s.calibration);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrate();
    setReady(true);
  }, [hydrate]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const { running, speed, tick } = useMeridian.getState();
      if (running) tick(speed);
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!ready) return;
    persistMeridian(ledger, checks, calibration);
  }, [ready, ledger, checks, calibration]);

  return <Shell>{children}</Shell>;
}
