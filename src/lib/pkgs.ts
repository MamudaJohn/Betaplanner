import { cache } from "node_modules/@types/react";
import { asc, eq } from "node_modules/drizzle-orm";
import { db } from "src/db";
import { packages } from "src/db/schema";


export const getPKGs = cache(
    async () => {
        const rows = await db.select().from(packages).where(eq(packages.isActive, true)).orderBy(asc(packages.sortOrder));
        if(rows[0]) return rows[0];
        return rows;
    }
);

