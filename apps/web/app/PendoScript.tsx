// The install snippet and the single pendo.initialize call run once per full page load, before hydration.
// Visitor identity is attached later by PendoIdentify with pendo.identify.
//
// The location transforms keep one-time credentials out of the URLs Pendo records:
// - /signup?token= (team invite token) and /auth/verify-email-change?token= (email change token)
// - /apps/<slug>/setup?code= (OAuth authorization code returned to app setup pages)
// - /auth/forgot-password/<id> (the reset request id is the password reset credential)
// They only change what Pendo records, never the browser URL. Do not add sanitizeUrl, annotateUrl,
// ignoreHashRouting, queryStringWhitelist, or xhrWhitelist here: any of them turns these transforms off.
const PENDO_SNIPPET = `(function(apiKey){
    (function(p,e,n,d,o){var v,w,x,y,z;o=p[d]=p[d]||{};o._q=o._q||[];
    v=['initialize','identify','updateOptions','pageLoad','track', 'trackAgent'];for(w=0,x=v.length;w<x;++w)(function(m){
    o[m]=o[m]||function(){o._q[m===v[0]?'unshift':'push']([m].concat([].slice.call(arguments,0)));};})(v[w]);
    y=e.createElement(n);y.async=!0;y.src='https://cdn.pendo-security.pendo-dev.com/agent/static/'+apiKey+'/pendo.js';
    z=e.getElementsByTagName(n)[0];z.parentNode.insertBefore(y,z);})(window,document,'script','pendo');
})('da676e08-1aaf-45a3-a028-9ddf1685c821');

pendo.initialize({
  visitor: {
    id: "",
  },
  location: {
    transforms: [
      {
        attr: "search",
        action: "ExcludeKeys",
        data: function (search, url) {
          var path = (url && url.pathname) || "";
          if (path === "/signup" || path === "/auth/verify-email-change") return ["token"];
          var segments = path.split("/");
          if (segments[1] === "apps" && segments[3] === "setup") return ["code"];
          return [];
        },
      },
      {
        attr: "pathname",
        action: "Replace",
        data: function (pathname) {
          var path = String(pathname || "");
          var prefix = "/auth/forgot-password/";
          if (path.indexOf(prefix) !== 0 || path.length === prefix.length) return path;
          return prefix + "redacted";
        },
      },
    ],
  },
});
`;

export function PendoScript({ nonce }: { nonce: string }): JSX.Element {
  return (
    // biome-ignore lint/security/noDangerouslySetInnerHtml: The Pendo install snippet must run as an inline script
    <script id="pendo-install" nonce={nonce} dangerouslySetInnerHTML={{ __html: PENDO_SNIPPET }} />
  );
}
