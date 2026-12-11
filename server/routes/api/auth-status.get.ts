import { defineHandler } from "nitro";
import { getRequestHeader, getRequestURL } from "nitro/h3";
import {
  getSessionFromCookie,
  isVerifiedAllowlistedOwner,
} from "../../utils/session";

/**
 * Public status for the auth page + owner gate.
 *
 * Deliberately minimal for anonymous callers: it must not disclose whether
 * owner accounts exist or whether registration is open (that helps an
 * attacker time a takeover attempt). `registrationOpen` is always false —
 * public sign-up is closed and only allowlisted owner emails may register
 * (enforced in the auth proxy). `isOwner` reflects only the caller's own
 * session.
 */
export default defineHandler(async (event) => {
  const url = getRequestURL(event);
  const session = await getSessionFromCookie(
    getRequestHeader(event, "cookie") ?? null,
    url.protocol === "http:",
  );
  const isOwner = session?.user
    ? await isVerifiedAllowlistedOwner(session.user)
    : false;

  return {
    registrationOpen: false,
    isOwner,
    // Back-compat alias for older clients.
    isAllowlisted: isOwner,
  };
});
