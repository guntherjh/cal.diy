type PendoMetadataValue = string | number | boolean | null;

interface PendoVisitorMetadata {
  id: string | number;
  [key: string]: PendoMetadataValue;
}

interface PendoAgent {
  identify: (options: { visitor: PendoVisitorMetadata }) => void;
  // Not stubbed by the install snippet, so it only exists once the agent script has loaded.
  clearSession?: () => void;
}

declare var pendo: PendoAgent | undefined;
