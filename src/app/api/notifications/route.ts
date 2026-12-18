import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/guards";
import { unreadNotification, visibleNotification } from "@/lib/notifications";

// Each person only ever sees their own notifications.
export const GET = withApi(async (req) => {
  const user = await requirePermission("notification:view");
  const unread = await db.notification.count({ where: unreadNotification(user.id) });
  if (new URL(req.url).searchParams.get("countOnly") === "1") return NextResponse.json({ unread });

  const rows = await db.notification.findMany({
    where: visibleNotification(user.id),
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return NextResponse.json({
    unread,
    items: rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      postId: n.postId,
      eventId: n.eventId,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
  });
});
