import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface PlannedFeatureViewProps {
  title: string;
  phase: string;
  description: string;
  capabilities: string[];
  backHref?: string;
  backLabel?: string;
}

export function PlannedFeatureView({
  title,
  phase,
  description,
  capabilities,
  backHref = "/",
  backLabel = "Back to Overview",
}: PlannedFeatureViewProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[length:var(--text-xl)] leading-[var(--leading-xl)] font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            <Badge variant="primary">{phase}</Badge>
          </div>
          <p className="mt-1.5 text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--text-subtext)]">
            {description}
          </p>
        </div>
        <Link href={backHref}>
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {backLabel}
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <CardTitle>Scheduled Milestone Scope</CardTitle>
          </div>
          <CardDescription>
            This workspace module is intentionally unimplemented in Phase 1 (Core Application) and
            contains no simulated or mock data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2 text-[length:var(--text-sm)] text-[var(--text-primary)]">
            {capabilities.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--surface-0)] bg-[var(--bg-base)] px-3 py-2"
              >
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
