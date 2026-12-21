import { useEffect, useState } from "react";

import { migrateDatabase } from "@/db/database-migration";
import { logError } from "@/logging/logger";
import { syncPlatformSessions } from "@/platforms/session";
import { checkForUpdate, type Release } from "@/updates";

export function useAppBootstrap() {
  const [release, setRelease] = useState<Release>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void checkForUpdate()
      .then(setRelease)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    void migrateDatabase()
      .then(() => {
        if (!active) return;
        void syncPlatformSessions();
        setReady(true);
      })
      .catch((error) => {
        logError("db.migration", "failed", error);
      });

    return () => {
      active = false;
    };
  }, []);

  return { ready, release, dismissUpdate: () => setRelease(undefined) };
}
