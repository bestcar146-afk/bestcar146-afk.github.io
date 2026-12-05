import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const FEED_BASE = "https://bestcarstar.com/auction/data";
const FEED_MAX_AGE_MS = 90 * 60 * 1000;
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
  "content-type": "application/json; charset=utf-8",
};

function response(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

async function json(url: string) {
  const result = await fetch(url, { cache: "no-store", headers: { accept: "application/json" } });
  if (!result.ok) throw new Error("Live auction data is temporarily unavailable.");
  return await result.json();
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (request.method !== "POST") return response(405, { code: "method_not_allowed", error: "Use POST." });

  const authorization = request.headers.get("authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return response(401, { code: "unauthorized", error: "Please log in before submitting a pre-bid." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) {
    console.error("place-live-bid is missing a required Supabase environment variable");
    return response(503, { code: "service_unavailable", error: "Pre-bids are temporarily unavailable." });
  }

  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user || authData.user.is_anonymous) {
    return response(401, { code: "unauthorized", error: "Please log in with a confirmed account before submitting a pre-bid." });
  }

  let body: { vehicleId?: unknown; maximumBidUsd?: unknown };
  try {
    body = await request.json();
  } catch {
    return response(400, { code: "invalid_request", error: "The pre-bid request was not valid." });
  }
  const vehicleId = typeof body.vehicleId === "string" ? body.vehicleId : "";
  const maximumBidUsd = Number(body.maximumBidUsd);
  if (!/^(PA[A-Z0-9-]{6,40}|AUTOBELL-[A-Z0-9-]{4,60})$/.test(vehicleId) ||
      !Number.isFinite(maximumBidUsd) || maximumBidUsd <= 0 ||
      !Number.isSafeInteger(Math.round(maximumBidUsd * 100))) {
    return response(400, { code: "invalid_bid", error: "Enter a valid maximum bid amount." });
  }

  try {
    const provider = vehicleId.startsWith("AUTOBELL-") ? "autobell" : "kolon";
    const [feed, fx, refresh] = await Promise.all([
      json(`${FEED_BASE}/${provider}-summary.json`),
      provider === "autobell" ? json(`${FEED_BASE}/fx.json`) : Promise.resolve(null),
      provider === "kolon" ? json("https://bestcarstar.com/auction/kolon-refresh.json") : Promise.resolve(null),
    ]);
    if (!Array.isArray(feed)) throw new Error("Live auction data is temporarily unavailable.");
    const listing = feed.find((item: Record<string, unknown>) => item?.id === vehicleId);
    if (!listing) return response(409, { code: "listing_unavailable", error: "This vehicle is no longer in the active listings." });

    const feedUpdatedAt = Date.parse(provider === "kolon" ? refresh?.updated_at || "" : listing.capturedAt || "");
    if (!Number.isFinite(feedUpdatedAt) || Date.now() - feedUpdatedAt > FEED_MAX_AGE_MS || feedUpdatedAt > Date.now() + 5 * 60 * 1000) {
      return response(503, { code: "stale_listing_data", error: "The auction listing has not refreshed recently. Please try again shortly." });
    }

    const close = typeof listing.close === "string" ? listing.close : "";
    if (listing.bidStatus !== "open" || !close || !Number.isFinite(Date.parse(close)) || Date.parse(close) <= Date.now()) {
      return response(409, { code: "bidding_closed", error: "Bidding has closed for this vehicle." });
    }

    let startingBid: number;
    let auctionHouse: string;
    let auctionStartsAt: string | null = null;
    if (provider === "kolon") {
      startingBid = Number(listing.start);
      auctionHouse = "Kolon Auto Auction";
    } else {
      const fxRate = Number(fx?.krw_per_usd);
      const checkedAt = Date.parse(fx?.checked_at || "");
      const currentKrw = Number(listing.currentBidKRW);
      if (fx?.status !== "ok" || !Number.isFinite(checkedAt) || Date.now() - checkedAt > 48 * 60 * 60 * 1000 ||
          !Number.isFinite(fxRate) || fxRate <= 0 || !Number.isFinite(currentKrw) || currentKrw <= 0) {
        return response(503, { code: "price_unavailable", error: "The current starting amount is unavailable. Please try again later." });
      }
      startingBid = Math.round((currentKrw / fxRate) * 100) / 100;
      auctionHouse = "Autobell Smart Auction";
      auctionStartsAt = typeof listing.auctionStart === "string" && Number.isFinite(Date.parse(listing.auctionStart)) ? listing.auctionStart : null;
    }
    if (!Number.isFinite(startingBid) || startingBid <= 0 || maximumBidUsd < startingBid) {
      return response(400, { code: "below_minimum", error: "Your maximum bid must be at least the current vehicle starting amount." });
    }

    const title = [listing.year, listing.make, listing.model, listing.trim].filter(value => value != null && String(value).trim()).join(" ").slice(0, 300);
    if (!title) return response(409, { code: "listing_unavailable", error: "This listing does not have enough vehicle information to accept a pre-bid." });
    const rawPhoto = Array.isArray(listing.images) ? listing.images[0] : null;
    let photoUrl: string | null = null;
    if (typeof rawPhoto === "string") {
      try {
        const image = new URL(rawPhoto);
        const allowedHost = provider === "kolon" ? image.hostname === "image.kolonautointernational.com" : image.hostname === "www.autobellglobal.com";
        if (image.protocol === "https:" && allowedHost && !image.username && !image.password) photoUrl = image.href;
      } catch { /* Images are optional; the vehicle and bid remain reviewable by ID and title. */ }
    }

    const serviceClient = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: bid, error } = await serviceClient.rpc("place_live_prebid", {
      p_user_id: authData.user.id,
      p_vehicle_id: vehicleId,
      p_auction_house: auctionHouse,
      p_title: title,
      p_starting_bid_usd: startingBid,
      p_bidding_closes_at: close,
      p_auction_starts_at: auctionStartsAt,
      p_photo_url: photoUrl,
      p_maximum_bid_usd: Math.round(maximumBidUsd * 100) / 100,
    });
    if (error) {
      if (error.code === "42501") return response(403, { code: "bidding_access_required", error: "Active bidding access is required before you can submit a pre-bid." });
      if (error.code === "23514") return response(409, { code: "listing_unavailable", error: "Bidding has closed or this vehicle is no longer available for pre-bids." });
      if (error.code === "22023") return response(400, { code: "invalid_bid", error: "The listing or maximum bid is invalid. Refresh and try again." });
      console.error("place_live_prebid database call failed", error.code || "unknown");
      return response(500, { code: "save_failed", error: "Your pre-bid could not be saved. Please refresh and try again." });
    }
    return response(200, { bid });
  } catch (error) {
    console.error("place-live-bid request failed", error instanceof Error ? error.message : "unknown error");
    return response(503, { code: "service_unavailable", error: "Live auction data is temporarily unavailable. Please try again." });
  }
});
