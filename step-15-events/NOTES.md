# Step 15 implementation notes

## Event-to-task and widget example flow

1. A manager subscribes to `sales.threshold_reached` for the signed-in company using webhook delivery. The webhook endpoint verifies the signed callback and stores each occurrence by `eventId` before acknowledging it.
2. When the outbox consumer delivers the threshold event, the endpoint forwards the small event to its MCP client. The event is a signal, not permission to act; follow-up tool calls still use the user's normal authorization.
3. The agent starts a monthly sales report Task using the existing sales tools, checks its status, and summarizes the result. It can present the sales summary with the existing `ui://sales-chart` widget. The widget data comes from the tenant-scoped sales tool, not from an expanded event payload.
4. If the client is offline, it resumes from the stored event cursor (or uses `events/poll`) and deduplicates by `eventId`. A client without Events uses `list_recent_events`.

Subscriptions are stored per user in the `org:<orgId>:user:<userId>` Durable Object and indexed by company in Neon for queue fan-out. This keeps user secrets with that user's state while allowing the consumer to enumerate same-company subscribers. Poll requests use the verified company from the OAuth caller, RLS, and an explicit `org_id` filter; callers cannot choose tenant IDs.

This is an example flow, not deployment or client-test evidence. Add the learner's live URL, client support results, screenshots, defence link, and reflection only after performing those steps.
