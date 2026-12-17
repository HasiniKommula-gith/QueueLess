import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  try {
    // 1. who is asking? must be a logged-in owner
    const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "");
    const { data: userData } = await supabaseAdmin.auth.getUser(token);
    const user = userData?.user;
    if (!user) return NextResponse.json({ error: "Please log in again" }, { status: 401 });

    const { paymentRowId } = await req.json();
    const { data: pay } = await supabaseAdmin.from("payments").select("*").eq("id", paymentRowId).maybeSingle();
    if (!pay) return NextResponse.json({ error: "Payment not found" }, { status: 404 });

    // 2. is this payment from THEIR shop?
    const { data: biz } = await supabaseAdmin.from("businesses").select("id")
      .eq("id", pay.business_id).eq("owner_id", user.id).maybeSingle();
    if (!biz) return NextResponse.json({ error: "Not your payment" }, { status: 403 });

    if (pay.status === "refunded") return NextResponse.json({ error: "Already refunded" }, { status: 400 });
    if (pay.status !== "paid" || !pay.payment_id) {
      return NextResponse.json({ error: "This payment is not complete" }, { status: 400 });
    }

    // 3. refund the full amount through Razorpay
    const rzp = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
    const refund = await rzp.payments.refund(pay.payment_id, { amount: pay.amount });

    await supabaseAdmin.from("payments").update({ status: "refunded", refund_id: refund.id }).eq("id", pay.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = (e as { error?: { description?: string } })?.error?.description ?? "Refund failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}