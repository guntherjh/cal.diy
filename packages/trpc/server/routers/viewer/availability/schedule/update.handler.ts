import { updateSchedule } from "@calcom/features/schedules/services/ScheduleService";
import { trackPendoServerEvent } from "@calcom/lib/server/pendoTrackEvent";
import { prisma } from "@calcom/prisma";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import type { TUpdateInputSchema } from "./update.schema";

type User = NonNullable<TrpcSessionUser>;
type UpdateOptions = {
  ctx: {
    user: { id: User["id"]; defaultScheduleId: User["defaultScheduleId"]; timeZone: User["timeZone"] };
  };
  input: TUpdateInputSchema;
};

export const updateHandler = async ({ input, ctx }: UpdateOptions) => {
  const { user } = ctx;
  const result = await updateSchedule({
    input,
    user,
    prisma,
  });

  trackPendoServerEvent({
    event: "Availability schedule updated",
    visitorId: user.id,
    properties: {
      schedule_id: input.scheduleId,
      is_default: input.isDefault ?? user.defaultScheduleId === input.scheduleId,
      availability_changed: !!input.schedule,
      time_zone_changed: !!input.timeZone && input.timeZone !== user.timeZone,
    },
  });

  return result;
};
