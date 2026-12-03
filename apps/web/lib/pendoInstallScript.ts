// Novus by Pendo install snippet plus the single app-entry pendo.initialize call.
// Rendered inline in <head> by both the App Router root layout and the Pages Router _document, so it
// runs once per full page load before React hydrates. Signed-in visitors are identified later by
// components/PendoIdentify.tsx.
//
// The location transforms keep credentials that Cal.diy puts in page URLs out of what Pendo records:
// - /auth/forgot-password/<reset request id> carries the password reset token in the path.
// - "token" carries email change, team invite, and connect-and-join tokens on several pages.
// - "code" is an OAuth authorization code on the /apps/<slug>/setup popup callbacks only, so it is
//   gated on that path to leave unrelated "code" parameters alone.
// Transforms must never throw: a throwing transform makes Pendo fall back to the untransformed URL.
export const PENDO_INSTALL_SCRIPT = `
(function(apiKey){
    (function(p,e,n,d,o){var v,w,x,y,z;o=p[d]=p[d]||{};o._q=o._q||[];
    v=['initialize','identify','updateOptions','pageLoad','track', 'trackAgent'];for(w=0,x=v.length;w<x;++w)(function(m){
    o[m]=o[m]||function(){o._q[m===v[0]?'unshift':'push']([m].concat([].slice.call(arguments,0)));};})(v[w]);
    y=e.createElement(n);y.async=!0;y.src='https://cdn.pendo-security.pendo-dev.com/agent/static/'+apiKey+'/pendo.js';
    z=e.getElementsByTagName(n)[0];z.parentNode.insertBefore(y,z);})(window,document,'script','pendo');
})('123cba57-7f37-4648-a464-9deb90d6e775');

pendo.initialize({
  visitor: { id: "" },
  location: {
    transforms: [
      {
        attr: "pathname",
        action: "Replace",
        data: function (pathname) {
          var prefix = "/auth/forgot-password/";
          var value = String(pathname || "");
          if (value.indexOf(prefix) !== 0 || value.length === prefix.length) return value;
          return prefix + "redacted";
        },
      },
      {
        attr: "search",
        action: "ExcludeKeys",
        data: function (search, url) {
          var keys = ["token"];
          var parts = String((url && url.pathname) || "").split("/");
          if (parts[1] === "apps" && parts[3] === "setup") keys.push("code");
          return keys;
        },
      },
    ],
  },
});
`;
