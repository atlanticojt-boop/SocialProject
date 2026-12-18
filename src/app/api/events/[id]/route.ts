import { NextResponse } from "next/server";
import { ApiError, readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { eventInclude, eventSchema, toEventDTO } from "@/lib/events";
import { requirePermission } from "@/lib/guards";
import { assertSameOrigin, clientIp } from "@/lib/security";

type Ctx = { params: Promise<{ id: string }> };

async function loadEvent(id: string) {
  const event = await db.event.findUnique({ where: { id } });
  if (!event) throw new ApiError(404, "Event not found.");
  return event;
}

// Developer can edit any event; Admin only events they created (decided by can()).
export const PATCH = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const { id } = await ctx.params;
  const existing = await loadEvent(id);
  const user = await requirePermission("event:edit", { ownerId: existing.createdById });
  const input = eventSchema.parse(await readJson(req));

  const row = await db.event.update({
    where: { id },
    data: {
      title: input.title,
      description: input.description,
      location: input.location,
      startsAt: new Date(input.startsAt),
      endsAt: input.endsAt ? new Date(input.endsAt) : null,
    },
    include: eventInclude,
  });
  await logActivity({ actorId: user.id, action: "event.update", entityType: "event", entityId: id, ipAddress: clientIp(req) });
  return NextResponse.json({ event: toEventDTO(row, user) });
});

export const DELETE = withApi<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const { id } = await ctx.params;
  const existing = await loadEvent(id);
  const user = await requirePermission("event:delete", { ownerId: existing.createdById });
  await db.event.delete({ where: { id } });
  await logActivity({
    actorId: user.id,
    action: "event.delete",
    entityType: "event",
    entityId: id,
    metadata: { title: existing.title },
    ipAddress: clientIp(req),
  });
  return NextResponse.json({ ok: true });
});
