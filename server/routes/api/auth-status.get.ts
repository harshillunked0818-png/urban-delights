import { defineHandler } from "nitro";
import { getRequestHeader, getRequestURL } from "nitro/h3";
import {
  MAX_OWNER_ACCOUNTS,
  countOwnerAccounts,
  getSessionFromCookie,
  isAllowlistedEmail,
} from "../../utils/session";

/**
 * Public status for the auth page + owner gate:
 * - registrationOpen: whether a new owner account may still register
 * - isAllowlisted: whether the currently signed-in user is an authorized owner
 */
export default defineHandler(async (event) => {
  const ownerCount = await countOwnerAccounts();
  const url = getRequestURL(event);
  const session = await getSessionFromCookie(
    getRequestHeader(event, "cookie") ?? null,
    url.protocol === "http:",
  );
  const isAllowlisted = session?.user
    ? await isAllowlistedEmail(session.user.email)
    : false;

  return {
    ownerCount,
    maxOwners: MAX_OWNER_ACCOUNTS,
    registrationOpen: ownerCount < MAX_OWNER_ACCOUNTS,
    isAllowlisted,
  };
});
