import { memo } from "react";
import { Outlet } from "react-router";
import type { MainContext } from "./types";

/**
 * The routed page, behind a memo boundary.
 *
 * Opening the sidebar is layout state, not page state, but it re-renders this
 * layout and with it `Outlet` and the whole route subtree. A song table of
 * thousands of rows takes seconds to re-render, so the page is held behind a
 * memo keyed on the outlet context: an unrelated re-render of the layout stops
 * here instead of reaching the table.
 */
export const PageHost = memo(function PageHost({
  context,
}: {
  context: MainContext;
}) {
  return <Outlet context={context} />;
});
