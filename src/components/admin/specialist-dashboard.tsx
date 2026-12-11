import Link from "next/link";
import { env } from "cloudflare:workers";

import type { Permission } from "@/lib/access";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Card, Button } from "@/components/ui";

type Item = {
  id: string;
  title: string;
};

type Section = {
  title: string;
  href: string;
  countSql: string;
  recentSql: string;
  createLabel?: string;
};

export async function SpecialistDashboard({
  name,
  can,
}: {
  name: string;
  can: (permission: Permission) => boolean;
}) {
  const sections: Section[] = [];

  if (can("properties.read")) {
    sections.push({
      title: "Properties",
      href: "/admin/properties",
      countSql: "SELECT COUNT(*) AS total FROM properties",
      recentSql: `
        SELECT id, title
        FROM properties
        ORDER BY created_at DESC, id
        LIMIT 5
      `,
      createLabel: can("properties.write") ? "New property" : undefined,
    });
  }

  if (can("enquiries.read")) {
    sections.push({
      title: "Enquiries",
      href: "/admin/enquiries",
      countSql: "SELECT COUNT(*) AS total FROM enquiries",
      recentSql: `
        SELECT id, name AS title
        FROM enquiries
        ORDER BY created_at DESC, id
        LIMIT 5
      `,
    });
  }

  if (can("articles.read")) {
    sections.push({
      title: "Articles",
      href: "/admin/articles",
      countSql: "SELECT COUNT(*) AS total FROM articles",
      recentSql: `
        SELECT id, title
        FROM articles
        ORDER BY created_at DESC, id
        LIMIT 5
      `,
      createLabel: can("articles.write") ? "New article" : undefined,
    });
  }

  if (can("pricing.manage")) {
    sections.push({
      title: "Active packages",
      href: "/admin/packages",
      countSql: "SELECT COUNT(*) AS total FROM packages WHERE is_active = 1",
      recentSql: `
        SELECT id, name AS title
        FROM packages
        WHERE is_active = 1
        ORDER BY name, id
        LIMIT 5
      `,
    });
  }

  const cards = await Promise.all(
    sections.map(async section => {
      const [count, recent] = await env.DB.batch([
        env.DB.prepare(section.countSql),
        env.DB.prepare(section.recentSql),
      ]);

      const row = count.results[0];
      if (typeof row !== "object" || row === null || !("total" in row) || typeof row.total !== "number") {
        throw new Error("Dashboard count query returned an invalid total.");
      }

      return {
        ...section,
        total: row.total,
        items: recent.results as Item[],
      };
    }),
  );

  return (
    <>
      <AdminPageTitle title={`Welcome back, ${name}`} />

      {cards.length === 0 && (
        <p>Choose an authorised section from the menu.</p>
      )}

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {cards.map(card => (
          <Card key={card.href} className="min-w-0">
            <h2 className="font-serif text-lg">
              {card.title} ({card.total})
            </h2>

            {card.items.length === 0 ? (
              <p>No records yet.</p>
            ) : (
              <ul className="my-3 divide-y divide-line">
                {card.items.map(item => (
                  <li key={item.id}>
                    <Link
                      className="block truncate py-2"
                      href={`${card.href}/${item.id}`}
                    >
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <Button href={card.href} variant="outline" size="sm">
                View all
              </Button>

              {card.createLabel && (
                <Button href={`${card.href}/new`} variant="primary" size="sm">
                  {card.createLabel}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}