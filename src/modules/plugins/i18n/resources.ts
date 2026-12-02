import { text, type ResourceDescriptor } from "../../../i18n/resources/descriptors";

/** Resource descriptors for the `oauth` namespace. */
export const oauthResources = {
  "oauth.connect": text("Button that starts a plugin's OAuth authorization."),
  "oauth.disconnect": text("Button that forgets a plugin's stored OAuth tokens."),
  "oauth.statusConnected": text("OAuth status: the plugin holds tokens."),
  "oauth.statusDisconnected": text(
    "OAuth status: the plugin has not been authorized yet."
  ),
  "oauth.finishing": text(
    "Shown on the OAuth callback page while the code is exchanged."
  ),
  "oauth.connected": text("OAuth callback succeeded."),
  "oauth.failed": text("OAuth callback failed."),
  "oauth.backToSettings": text("Returns from the OAuth callback to Settings."),
  "oauth.missingCode": text(
    "OAuth callback error: the provider returned no authorization code."
  ),
  "oauth.noPending": text(
    "OAuth callback error: no authorization was in progress in this browser."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
