import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing payment details" }, { status: 400 });
    }

    // Razorpay signs "order_id|payment_id" with your secret. We recompute and compare.
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const valid =
      expected.length === razorpay_signature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));
    if (!valid) {
      return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
    }

    const { data: ticket, error } = await supabaseAdmin.rpc("finish_paid_join", {
      p_order_id: razorpay_order_id,
      p_payment_id: razorpay_payment_id,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ ticket });
  } catch {
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}