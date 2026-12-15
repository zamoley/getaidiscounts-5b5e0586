DROP POLICY "anyone can read vote totals" ON public.deal_votes;

REVOKE SELECT ON public.deal_votes FROM anon, authenticated;