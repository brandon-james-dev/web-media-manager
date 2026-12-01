import { template, text, type ResourceDescriptor } from "./descriptors";

/** Resource descriptors for the `source` namespace. */
export const sourceResources = {
  "source.filter": text("Opens the music source filter."),
  "source.editableNamed": template(
    "Tooltip for a source whose library can be edited here.",
    ["source"]
  ),
  "source.readOnlyNamed": template(
    "Tooltip for a source whose library cannot be edited here.",
    ["source"]
  ),
  "source.add": text("Opens the flow that attaches a new music source."),
  "source.addTitle": text("Heading of the add-source flow."),
  "source.addDescription": text("Invites the user to pick a source type."),
  "source.addFailed": template(
    "Toast shown when a source could not be added.",
    ["name"]
  ),
  "source.updated": template(
    "Toast shown after the named source is updated.",
    ["name"]
  ),
  "source.updateFailed": template(
    "Toast shown when the named source could not be updated.",
    ["name"]
  ),
  "source.editNamed": template(
    "Names the source being edited, as a dialog title or button label.",
    ["name"]
  ),
  "source.syncNamed": template(
    "Accessible name of the button that re-syncs the named source.",
    ["name"]
  ),
  "source.removeNamed": template(
    "Accessible name of the button that removes the named source.",
    ["name"]
  ),
  "source.notSupported": text(
    "Shown for a source type this browser cannot use."
  ),
  "source.removing": text(
    "Progress notification title while a music source is removed."
  ),
  "source.removeFailed": text(
    "Toast shown when a music source could not be removed."
  ),
  "source.removeTitle": text(
    "Title of the dialog that confirms removing a music source, and its confirm button."
  ),
  "source.removeDescription": text(
    "Explains that removing a source keeps the songs already imported."
  ),
  "source.noneAdded": text("Shown when no music source has been added yet."),
  "source.kindLocal": text(
    "Badge for a source that reads a folder on this computer."
  ),
  "source.kindServer": text("Badge for a source served by a WMM server."),
  "source.kindSync": text(
    "Badge for a portable device used as a sync target."
  ),
  "source.kindPlugin": text(
    "Badge for a source contributed by an installed plugin."
  ),
  "source.localDescription": text(
    "One-line description of the on-device source type."
  ),
  "source.syncDescription": text(
    "One-line description of the sync-device source type."
  ),
  "source.subsonicName": text("Display name of the Subsonic source type."),
  "source.subsonicDescription": text(
    "One-line description of the Subsonic source type."
  ),
  "source.connect": text("Confirms the connection settings of a source."),
  "source.connecting": text(
    "Shown while a source connection is being established."
  ),
  "source.connectFailed": text(
    "Shown when a source connection failed for an unknown reason."
  ),
  "source.invalidCredentials": text(
    "Shown when a server rejected the username or password."
  ),
  "source.serverUnreachable": text(
    "Shown when a server could not be reached."
  ),
  "source.folderUnsupported": text(
    "Shown when the browser cannot pick a folder."
  ),
  "source.folderNamedAlreadyAdded": template(
    "Shown when the named folder is already part of the source.",
    ["name"]
  ),
  "source.folderAlreadyAdded": template(
    "Shown when the named folder is already part of the source.",
    ["name"]
  ),
  "source.chooseAtLeastOneFolder": text(
    "Shown when a source needs at least one folder."
  ),
  "source.chooseFolder": text("Invites the user to pick a folder."),
  "source.fieldRequired": template(
    "Shown when a required field is empty.",
    ["field"]
  ),
  "source.checkingServer": text(
    "Shown while the form asks the server what it is."
  ),
  "source.serverInfo": text(
    "Placeholder in the server info box before anything has been detected."
  ),
  "source.openSubsonicDetected": text(
    "Title shown when the server reports Open Subsonic support."
  ),
  "source.subsonicDetected": text(
    "Shown when the server does not report Open Subsonic support."
  ),
  "source.extensionSupported": text(
    "Accessible label for an extension this app can use."
  ),
  "source.extensionUnsupported": text(
    "Accessible label for an extension this app cannot use."
  ),
  "source.extensionSongLyrics": text(
    "What the app does with the songLyrics extension."
  ),
  "source.noExtensionsReported": text(
    "Shown when an Open Subsonic server did not report its extensions."
  ),
  "source.moreUnsupportedExtensions": template(
    "Summarises how many extensions the server offers that the app cannot use.",
    ["count"]
  ),
  "source.removeFolderNamed": template(
    "Accessible name of the button that drops the named folder.",
    ["name"]
  ),
  "source.addFolder": text(
    "Accessible name of the button that adds a folder."
  ),
  "source.addAnotherFolder": text("Adds one more folder to the source."),
  "source.clickToChangeFolder": text("Hint under a picked folder."),
  "source.browseForFolder": text("Hint under the empty folder picker."),
  "source.musicFolders": text("Label of the folder list field."),
  "source.serverUrl": text("Label of the server URL field."),
  "source.username": text("Label of the account name field."),
  "source.password": text("Label of the password field."),
  "source.musicFolderId": text(
    "Label of the optional music folder id field."
  ),
  "source.usernamePlaceholder": text(
    "Placeholder of the account name field."
  ),
  "source.enterServerUrl": text(
    "Shown when the server URL field is empty."
  ),
  "source.invalidServerUrl": text(
    "Shown when the server URL is not an http(s) URL."
  ),
  "source.usernameRequired": text(
    "Shown when the account name field is empty."
  ),
  "source.passwordRequired": text(
    "Shown when the password field is empty."
  ),
  "source.credentialsRequired": text(
    "Shown when the server URL, account name or password is missing."
  ),
  "source.urlAndUsernameRequired": text(
    "Shown when the server URL or account name is missing."
  ),
} as const satisfies Record<string, ResourceDescriptor>;
