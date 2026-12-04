import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

// Ne s'exécute que sur le panel admin.
export const config = {
  matcher: ["/admin/:path*"],
};
