type PendoMetadataValue = string | number | boolean | null | undefined | string[];

type PendoMetadata = {
  id: string | number;
  [key: string]: PendoMetadataValue;
};

type PendoLocationTransform =
  | { attr: "search"; action: "AllowOnlyKeys" | "ExcludeKeys"; data: (search: string, url: URL) => string[] }
  | { attr: "search" | "pathname" | "hash"; action: "Replace"; data: (value: string, url: URL) => string }
  | { attr: "search" | "pathname" | "hash"; action: "Clear" };

interface PendoInitializeOptions {
  visitor: PendoMetadata;
  account?: PendoMetadata;
  location?: { transforms: PendoLocationTransform[] };
  events?: { ready?: () => void };
}

interface PendoAgent {
  initialize: (options: PendoInitializeOptions) => void;
  identify: (identity: { visitor: PendoMetadata; account?: PendoMetadata }) => void;
  // Not stubbed by the install snippet, so it only exists once the agent script has loaded.
  clearSession?: () => void;
}

declare var pendo: PendoAgent | undefined;
