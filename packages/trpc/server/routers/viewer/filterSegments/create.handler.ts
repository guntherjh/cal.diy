import { FilterSegmentRepository } from "@calcom/features/data-table/repositories/filterSegment";
import type { TCreateFilterSegmentInputSchema } from "@calcom/features/data-table/repositories/filterSegment.type";
import { pendoTrack } from "@calcom/lib/server/pendoTrack";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";

export const createFilterSegmentHandler = async ({
  ctx,
  input,
}: {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TCreateFilterSegmentInputSchema;
}) => {
  const repository = new FilterSegmentRepository();
  const segment = await repository.create({
    userId: ctx.user.id,
    input,
  });

  await pendoTrack({
    event: "Filter segment saved",
    visitorId: ctx.user.id,
    accountId: ctx.user.organizationId,
    properties: {
      table_identifier: input.tableIdentifier,
      scope: input.scope,
      active_filter_count: input.activeFilters?.length ?? 0,
    },
  });

  return segment;
};
