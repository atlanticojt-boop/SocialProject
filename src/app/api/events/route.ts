import { NextResponse } from "next/server";
import { readJson, withApi } from "@/lib/api";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { eventInclude, eventSchema, toEventDTO } from "@/lib/events";
import { requirePermission } from "@/lib/guards";
import { notifyAll } from "@/lib/notifications";
import { assertSameOrigin, clientIp } from "@/lib/security";

export const POST = withApi(async (req) => {
  assertSameOrigin(req);
  const user = await requirePermission("event:create");
  const input = eventSchema.parse(await readJson(req));

  const row = await db.event.create({
    data: {
      title: input.title,
      description: input.description,
      location: input.location,
      startsAt: new Date(input.startsAt),
      endsAt: input.endsAt ? new Date(input.endsAt) : null,
      createdById: user.id,
    },
    include: eventInclude,
  });
  await logActivity({ actorId: user.id, action: "event.create", entityType: "event", entityId: row.id, ipAddress: clientIp(req) });
  await notifyAll({
    actorId: user.id,
    type: "EVENT_CREATED",
    title: `New event: ${row.title}`,
    body: row.location,
    eventId: row.id,
  });
  return NextResponse.json({ event: toEventDTO(row, user) }, { status: 201 });
});
