import { auth, currentUser } from "@clerk/nextjs/server";
export { auth, currentUser };
export type ClerkAuth = ReturnType<typeof auth>;
