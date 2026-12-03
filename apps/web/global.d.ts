type PendoMetadataValue = string | number | boolean | null | undefined;

interface PendoVisitor {
  id: string;
  [key: string]: PendoMetadataValue;
}

interface PendoAccount {
  id: string;
  [key: string]: PendoMetadataValue;
}

interface PendoIdentity {
  visitor: PendoVisitor;
  account?: PendoAccount;
}

interface PendoLocationUrl {
  pathname: string;
}

type PendoLocationTransform =
  | {
      attr: "search";
      action: "ExcludeKeys";
      data: (search: string, url: PendoLocationUrl) => string[];
    }
  | {
      attr: "pathname";
      action: "Replace";
      data: (pathname: string, url: PendoLocationUrl) => string;
    };

interface PendoInitializeOptions extends PendoIdentity {
  location?: { transforms: PendoLocationTransform[] };
  events?: { ready?: () => void };
}

interface PendoAgent {
  initialize: (options: PendoInitializeOptions) => void;
  identify: (identity: PendoIdentity) => void;
  // Not stubbed by the install snippet, so it only exists once the agent script has loaded.
  clearSession?: () => void;
}

interface Window {
  pendo?: PendoAgent;
}
