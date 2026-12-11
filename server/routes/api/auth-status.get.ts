import { defineHandler } from "nitro";
import { getRequestHeader, getRequestURL } from "nitro/h3";
import { getSessionFromCookie } from "../../utils/session";

/**
 * Public status for the auth page + owner gate.
 *
 * Access is fully open: anyone may create an account and sign in to the
 * Owner Console (all caps removed at the owner's request). `isOwner`
 * reflects only the caller's own session: true when signed in.
 */
export default defineHandler(async (event) => {
  const url = getRequestURL(event);
  const session = await getSessionFromCookie(
    getRequestHeader(event, "cookie") ?? null,
    url.protocol === "http:",
  );
  const isOwner = !!session?.user;

  return {
    registrationOpen: true,
    isOwner,
    // Back-compat alias for older clients.
    isAllowlisted: isOwner,
  };
});
