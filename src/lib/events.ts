import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { can } from "./permissions";
import type { EventDTO } from "./event-meta";
import type { SessionUser } from "./session";

export const eventInclude = { createdBy: true } satisfies Prisma.EventInclude;
type EventRow = Prisma.EventGetPayload<{ include: typeof eventInclude }>;

export function toEventDTO(row: EventRow, user: SessionUser): EventDTO {
  const actor = { id: user.id, role: user.role };
  const resource = { ownerId: row.createdById };
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt?.toISOString() ?? null,
    createdBy: { id: row.createdBy.id, fullName: row.createdBy.fullName },
    canEdit: can(actor, "event:edit", resource),
    canDelete: can(actor, "event:delete", resource),
  };
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .nullish()
    .transform((v) => (v ? v : null));

export const eventSchema = z
  .object({
    title: z.string().trim().min(1, "Add a title.").max(150, "Use at most 150 characters."),
    description: optionalText(2000),
    location: optionalText(150),
    startsAt: z.string().datetime({ message: "Choose a start date and time." }),
    endsAt: z.string().datetime({ message: "Choose a valid end time." }).nullish(),
  })
  .refine((d) => !d.endsAt || new Date(d.endsAt) >= new Date(d.startsAt), {
    path: ["endsAt"],
    message: "The end must be after the start.",
  });
