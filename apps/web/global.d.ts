type PendoMetadataValue = string | number | boolean | null;

interface PendoIdentity {
  visitor: { id: string | number } & Record<string, PendoMetadataValue>;
  account?: { id: string | number } & Record<string, PendoMetadataValue>;
}

interface PendoAgent {
  initialize: (options: PendoIdentity & Record<string, unknown>) => void;
  identify: (identity: PendoIdentity) => void;
  // Only defined once the agent script has loaded, the install snippet does not stub them.
  clearSession?: () => void;
  isReady?: () => boolean;
}

declare var pendo: PendoAgent;
