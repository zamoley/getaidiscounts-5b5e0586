import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { createHash } from "crypto";

type VoteInput = {
  dealId: string;
  vote: "worked" | "broken";
};

export async function getVoteCountsForDeal(dealId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: rows, error } = await supabaseAdmin
    .from("deal_votes")
    .select("vote")
    .eq("deal_id", dealId);

  if (error) {
    throw new Error("Failed to load vote counts");
  }

  return {
    worked: rows?.filter((r: { vote: string }) => r.vote === "worked").length ?? 0,
    broken: rows?.filter((r: { vote: string }) => r.vote === "broken").length ?? 0,
  };
}

export async function castVoteForDeal(data: VoteInput) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
  const ua = getRequestHeader("user-agent") ?? "unknown";
  const fingerprint = createHash("sha256")
    .update(`${ip}|${ua}|${data.dealId}`)
    .digest("hex");

  const { error } = await supabaseAdmin.from("deal_votes").insert({
    deal_id: data.dealId,
    vote: data.vote,
    voter_fingerprint: fingerprint,
  });

  if (error) {
    if ((error as { code?: string }).code === "23505") {
      return { ok: false as const, reason: "already_voted" as const };
    }
    throw new Error("Failed to record vote");
  }

  const counts = await getVoteCountsForDeal(data.dealId);
  return { ok: true as const, counts };
}
